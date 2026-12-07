import copy
import json
import os
import sqlite3
import threading
import time
from datetime import datetime
from typing import Any, Dict, List, Optional

from bson import ObjectId
from dotenv import load_dotenv
from motor.motor_asyncio import AsyncIOMotorClient
from pymongo.errors import ConfigurationError, PyMongoError

load_dotenv()

MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017/drowsiness_db")
SQLITE_FALLBACK_PATH = os.getenv(
    "SQLITE_FALLBACK_PATH",
    os.path.join(os.path.dirname(os.path.dirname(__file__)), "drowsiness_fallback.sqlite3"),
)


def _serialize_doc(doc: Dict[str, Any]) -> str:
    payload = {}
    for k, v in doc.items():
        if isinstance(v, ObjectId):
            payload[k] = {"__oid__": str(v)}
        elif isinstance(v, datetime):
            payload[k] = {"__dt__": v.isoformat()}
        else:
            payload[k] = v
    return json.dumps(payload, ensure_ascii=False)


def _deserialize_doc(raw: str) -> Dict[str, Any]:
    data = json.loads(raw)
    out: Dict[str, Any] = {}
    for k, v in data.items():
        if isinstance(v, dict) and "__oid__" in v:
            out[k] = ObjectId(v["__oid__"])
        elif isinstance(v, dict) and "__dt__" in v:
            out[k] = datetime.fromisoformat(v["__dt__"])
        else:
            out[k] = v
    return out


def _normalize_id_val(val: Any) -> str:
    return str(val) if isinstance(val, ObjectId) else str(val)


def _matches(doc: Dict[str, Any], query: Optional[Dict[str, Any]]) -> bool:
    if not query:
        return True
    for key, cond in query.items():
        val = doc.get(key)
        if key == "_id":
            if _normalize_id_val(val) != _normalize_id_val(cond):
                return False
            continue
        if isinstance(cond, dict):
            for op, target in cond.items():
                if val is None:
                    return False
                if op == "$gte" and not (val >= target):
                    return False
                elif op == "$gt" and not (val > target):
                    return False
                elif op == "$lte" and not (val <= target):
                    return False
                elif op == "$lt" and not (val < target):
                    return False
                elif op == "$ne" and not (val != target):
                    return False
        else:
            if val != cond:
                return False
    return True


def _apply_projection(
    doc: Dict[str, Any], projection: Optional[Dict[str, int]]
) -> Dict[str, Any]:
    res = copy.deepcopy(doc)
    if not projection:
        return res
    include_keys = [k for k, v in projection.items() if v and k != "_id"]
    if include_keys:
        out = {k: res[k] for k in include_keys if k in res}
        if projection.get("_id", 1) != 0 and "_id" in res:
            out["_id"] = res["_id"]
        return out
    for k, v in projection.items():
        if v == 0:
            res.pop(k, None)
    return res


class _InsertOneResult:
    def __init__(self, inserted_id: Any):
        self.inserted_id = inserted_id


class _UpdateResult:
    def __init__(self, matched_count: int, modified_count: int):
        self.matched_count = matched_count
        self.modified_count = modified_count


class _DeleteResult:
    def __init__(self, deleted_count: int):
        self.deleted_count = deleted_count


class SQLiteCursor:
    def __init__(self, docs: List[Dict[str, Any]]):
        self._docs = docs

    def sort(self, key: str, direction: int = 1) -> "SQLiteCursor":
        reverse = direction < 0
        self._docs.sort(
            key=lambda d: (d.get(key) is not None, d.get(key)),
            reverse=reverse,
        )
        return self

    async def to_list(self, length: Optional[int] = None) -> List[Dict[str, Any]]:
        if length is None:
            return [copy.deepcopy(d) for d in self._docs]
        return [copy.deepcopy(d) for d in self._docs[:length]]


class SQLiteCollection:
    def __init__(self, store: "SQLiteFallbackStore", name: str):
        self._store = store
        self._name = name

    def _load_all(self) -> List[tuple]:
        with self._store.lock:
            cur = self._store.conn.execute(
                "SELECT id, doc_json FROM documents WHERE collection = ?",
                (self._name,),
            )
            return [(row[0], _deserialize_doc(row[1])) for row in cur.fetchall()]

    async def find_one(
        self,
        query: Optional[Dict[str, Any]] = None,
        projection: Optional[Dict[str, int]] = None,
    ) -> Optional[Dict[str, Any]]:
        for _, doc in self._load_all():
            if _matches(doc, query):
                return _apply_projection(doc, projection)
        return None

    def find(
        self,
        query: Optional[Dict[str, Any]] = None,
        projection: Optional[Dict[str, int]] = None,
    ) -> SQLiteCursor:
        matched = [
            _apply_projection(doc, projection)
            for _, doc in self._load_all()
            if _matches(doc, query)
        ]
        return SQLiteCursor(matched)

    async def insert_one(self, document: Dict[str, Any]) -> _InsertOneResult:
        oid = document.get("_id")
        if not isinstance(oid, ObjectId):
            oid = ObjectId()
        document["_id"] = oid
        doc_copy = copy.deepcopy(document)
        with self._store.lock:
            self._store.conn.execute(
                "INSERT OR REPLACE INTO documents (id, collection, doc_json) VALUES (?, ?, ?)",
                (str(oid), self._name, _serialize_doc(doc_copy)),
            )
            self._store.conn.commit()
        return _InsertOneResult(oid)

    async def update_one(
        self,
        query: Dict[str, Any],
        update: Dict[str, Any],
        upsert: bool = False,
    ) -> _UpdateResult:
        for row_id, doc in self._load_all():
            if _matches(doc, query):
                set_fields = update.get("$set", {})
                doc.update(copy.deepcopy(set_fields))
                with self._store.lock:
                    self._store.conn.execute(
                        "UPDATE documents SET doc_json = ? WHERE id = ? AND collection = ?",
                        (_serialize_doc(doc), row_id, self._name),
                    )
                    self._store.conn.commit()
                return _UpdateResult(1, 1)

        if upsert:
            new_doc: Dict[str, Any] = {}
            for k, v in query.items():
                if not isinstance(v, dict):
                    new_doc[k] = v
            new_doc.update(copy.deepcopy(update.get("$set", {})))
            await self.insert_one(new_doc)
            return _UpdateResult(1, 1)

        return _UpdateResult(0, 0)

    async def delete_one(self, query: Dict[str, Any]) -> _DeleteResult:
        for row_id, doc in self._load_all():
            if _matches(doc, query):
                with self._store.lock:
                    self._store.conn.execute(
                        "DELETE FROM documents WHERE id = ? AND collection = ?",
                        (row_id, self._name),
                    )
                    self._store.conn.commit()
                return _DeleteResult(1)
        return _DeleteResult(0)

    async def delete_many(self, query: Dict[str, Any]) -> _DeleteResult:
        ids_to_delete = [
            row_id for row_id, doc in self._load_all() if _matches(doc, query)
        ]
        if not ids_to_delete:
            return _DeleteResult(0)
        with self._store.lock:
            self._store.conn.executemany(
                "DELETE FROM documents WHERE id = ? AND collection = ?",
                [(rid, self._name) for rid in ids_to_delete],
            )
            self._store.conn.commit()
        return _DeleteResult(len(ids_to_delete))

    async def count_documents(self, query: Optional[Dict[str, Any]] = None) -> int:
        return sum(1 for _, doc in self._load_all() if _matches(doc, query))


class SQLiteFallbackStore:
    def __init__(self, db_path: str):
        self.db_path = db_path
        self.lock = threading.Lock()
        self.conn = sqlite3.connect(db_path, check_same_thread=False)
        self.conn.execute(
            """
            CREATE TABLE IF NOT EXISTS documents (
                id TEXT NOT NULL,
                collection TEXT NOT NULL,
                doc_json TEXT NOT NULL,
                PRIMARY KEY (id, collection)
            )
            """
        )
        self.conn.commit()

    def collection(self, name: str) -> SQLiteCollection:
        return SQLiteCollection(self, name)


class ResilientCursorProxy:
    def __init__(self, db_manager: "ResilientDatabase", col_name: str, query, projection):
        self._db = db_manager
        self._col_name = col_name
        self._query = query
        self._projection = projection
        self._sort_args = None

    def sort(self, key: str, direction: int = 1) -> "ResilientCursorProxy":
        self._sort_args = (key, direction)
        return self

    async def to_list(self, length: Optional[int] = None):
        if self._db.use_sqlite:
            cur = self._db.sqlite_store.collection(self._col_name).find(
                self._query, self._projection
            )
            if self._sort_args:
                cur.sort(*self._sort_args)
            return await cur.to_list(length)

        try:
            motor_col = getattr(self._db.mongo_db, self._col_name)
            cur = (
                motor_col.find(self._query, self._projection)
                if self._projection is not None
                else motor_col.find(self._query)
            )
            if self._sort_args:
                cur = cur.sort(*self._sort_args)
            return await cur.to_list(length)
        except PyMongoError as exc:
            self._db.activate_sqlite_fallback(str(exc))
            cur = self._db.sqlite_store.collection(self._col_name).find(
                self._query, self._projection
            )
            if self._sort_args:
                cur.sort(*self._sort_args)
            return await cur.to_list(length)


class ResilientCollectionProxy:
    def __init__(self, db_manager: "ResilientDatabase", name: str):
        self._db = db_manager
        self._name = name

    def find(self, query: Optional[Dict[str, Any]] = None, projection: Optional[Dict[str, int]] = None):
        return ResilientCursorProxy(self._db, self._name, query or {}, projection)

    async def _call(self, method_name: str, *args, **kwargs):
        if self._db.use_sqlite:
            await self._db.maybe_recover_mongodb()
        if not self._db.use_sqlite:
            try:
                motor_col = getattr(self._db.mongo_db, self._name)
                return await getattr(motor_col, method_name)(*args, **kwargs)
            except Exception as exc:
                self._db.activate_sqlite_fallback(str(exc))
        sqlite_col = self._db.sqlite_store.collection(self._name)
        return await getattr(sqlite_col, method_name)(*args, **kwargs)

    async def find_one(self, *args, **kwargs):
        return await self._call("find_one", *args, **kwargs)

    async def insert_one(self, *args, **kwargs):
        return await self._call("insert_one", *args, **kwargs)

    async def update_one(self, *args, **kwargs):
        return await self._call("update_one", *args, **kwargs)

    async def delete_one(self, *args, **kwargs):
        return await self._call("delete_one", *args, **kwargs)

    async def delete_many(self, *args, **kwargs):
        return await self._call("delete_many", *args, **kwargs)

    async def count_documents(self, *args, **kwargs):
        return await self._call("count_documents", *args, **kwargs)


class ResilientDatabase:
    def __init__(self, mongo_uri: str, sqlite_path: str):
        self.mongo_uri = mongo_uri
        self.sqlite_store = SQLiteFallbackStore(sqlite_path)
        self.mongo_client = None
        self.mongo_db = None
        self.use_sqlite = False
        self.fallback_reason: Optional[str] = None
        self._last_recovery_attempt = 0.0
        self._init_mongo_client()

    def _init_mongo_client(self) -> bool:
        try:
            client = AsyncIOMotorClient(
                self.mongo_uri, serverSelectionTimeoutMS=4000
            )
            try:
                mdb = client.get_default_database()
            except ConfigurationError:
                mdb = client["drowsiness_db"]
            self.mongo_client = client
            self.mongo_db = mdb
            self.use_sqlite = False
            self.fallback_reason = None
            print("MongoDB client initialized.")
            return True
        except Exception as exc:
            self.activate_sqlite_fallback(str(exc))
            return False

    async def maybe_recover_mongodb(self, force: bool = False) -> bool:
        if not self.use_sqlite:
            return True
        now = time.monotonic()
        if not force and (now - self._last_recovery_attempt) < 30.0:
            return False
        self._last_recovery_attempt = now
        try:
            client = AsyncIOMotorClient(
                self.mongo_uri, serverSelectionTimeoutMS=3500
            )
            await client.admin.command("ping")
            try:
                mdb = client.get_default_database()
            except ConfigurationError:
                mdb = client["drowsiness_db"]
            self.mongo_client = client
            self.mongo_db = mdb
            self.use_sqlite = False
            self.fallback_reason = None
            print("[INFO] Reconnected to MongoDB Atlas successfully.")
            return True
        except Exception as exc:
            self.fallback_reason = str(exc)
            return False

    def activate_sqlite_fallback(self, reason: str):
        if not self.use_sqlite:
            self.use_sqlite = True
            self.fallback_reason = reason
            print(
                f"[WARN] MongoDB unreachable ({reason}). "
                f"Switched to persistent SQLite fallback at {self.sqlite_store.db_path}"
            )

    @property
    def mode(self) -> str:
        return "sqlite_fallback" if self.use_sqlite else "mongodb"

    def __getattr__(self, name: str) -> ResilientCollectionProxy:
        return ResilientCollectionProxy(self, name)


db = ResilientDatabase(MONGO_URI, SQLITE_FALLBACK_PATH)
