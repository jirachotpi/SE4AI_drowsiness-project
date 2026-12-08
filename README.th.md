<div align="center">

# ระบบตรวจจับความง่วงและอาการหลับในขณะขับขี่แบบเรียลไทม์ด้วย AI

**แพลตฟอร์มคอมพิวเตอร์วิทัศน์แบบ Hybrid Edge-Browser & Cloud ด้วย MediaPipe FaceMesh 478 จุด, สมการ Eye Aspect Ratio (EAR), FastAPI, MongoDB และ React 19**

[![English](https://img.shields.io/badge/README-English-blue?style=for-the-badge)](README.md)
[![ภาษาไทย](https://img.shields.io/badge/README-ภาษาไทย-orange?style=for-the-badge)](README.th.md)
[![Live Interactive Demo](https://img.shields.io/badge/ทดลองใช้งานจริง-Vercel-10b981?style=for-the-badge&logo=vercel)](https://ai-drowsiness-project.vercel.app/)
[![Portfolio](https://img.shields.io/badge/โปรเจกต์ทั้งหมด-%40jirachotpi-181717?style=for-the-badge&logo=github)](https://github.com/jirachotpi)

![Python](https://img.shields.io/badge/Python_3.11-3776AB?logo=python&logoColor=white)
![MediaPipe](https://img.shields.io/badge/MediaPipe_FaceMesh-0097A7?logo=google&logoColor=white)
![OpenCV](https://img.shields.io/badge/OpenCV-5C3EE8?logo=opencv&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB_Atlas-47A248?logo=mongodb&logoColor=white)
![React](https://img.shields.io/badge/React_19-61DAFB?logo=react&logoColor=black)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_v4-06B6D4?logo=tailwindcss&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?logo=docker&logoColor=white)

<br />
<br />

<img src="docs/assets/web_camera_ai.png" alt="Real-Time Facial & Eye Fatigue Analyzer" width="94%" />
<p><em>หน้าจอวิเคราะห์ดวงตาและจำลองสัญญาณชีวมาตรแบบเรียลไทม์ แสดงกราฟคลื่นค่า EAR จำนวนครั้งที่เริ่มวูบสะสม และระบบแจ้งเตือนหลายระดับ</em></p>

</div>

---

## ภาพรวมระบบ

อาการวูบและหลับในเพียงเสี้ยววินาทีคือต้นเหตุหลักของอุบัติเหตุรุนแรงบนท้องถนน แพลตฟอร์มนี้พัฒนาขึ้นในรายวิชา **Software Engineering for AI (SE4AI)** เพื่อเฝ้าระวังความเหนื่อยล้าของผู้ขับขี่ตั้งแต่ระดับเริ่มต้นจนถึงขั้นวิกฤต โดยออกแบบสถาปัตยกรรมให้ทำงานประสานกันได้ 2 รูปแบบ

1. **ประมวลผล AI บนเบราว์เซอร์โดยตรง (`@mediapipe/tasks-vision` WebGL / WebAssembly)** รันโมเดล **MediaPipe FaceLandmarker 478 จุด** บนเครื่องผู้ใช้ทันทีโดยไม่ต้องส่งภาพวิดีโอข้ามเครือข่าย ลดความหน่วงเป็นศูนย์และรักษาความเป็นส่วนตัวของภาพจากกล้อง มาพร้อม **โหมดจำลองสัญญาณชีวมาตร (Synthetic Biometric Simulator)** ให้ทดสอบการทำงานได้ครบทุกสถานการณ์แม้ไม่มีกล้อง Webcam
2. **ระบบหลังบ้านและคลังข้อมูลความปลอดภัย (`FastAPI` + `OpenCV` + `Motor / MongoDB`)** รองรับการประมวลผลภาพฝั่งเซิร์ฟเวอร์ (`POST /api/detect`) แยกสิทธิ์ผู้ขับขี่และผู้ดูแลระบบด้วย **JWT (`HS256` + `bcrypt`)** ปรับจูนความไวของโมเดลได้จากหน้าคอนโซล และเก็บประวัติความเสี่ยงเพื่อนำมาวิเคราะห์แนวโน้มรายบุคคลหรือทั้งฟลีตขนส่ง
3. **โหมดสาธิตแบบคลิกเดียวบน [Vercel](https://ai-drowsiness-project.vercel.app/)** เปิดให้ทดลองได้ทั้งมุมมองผู้ขับขี่ (`Driver Demo`) และมุมมองผู้ดูแลระบบ (`Fleet Admin Console`) พร้อมปุ่มสลับภาษา **`EN / TH`** ครบทุกหน้า

> **ทดลองใช้งานเว็บจริง:** [**https://ai-drowsiness-project.vercel.app/**](https://ai-drowsiness-project.vercel.app/)  
> **รวมโปรเจกต์ AI & Computer Vision อื่น ๆ:** [**@jirachotpi บน GitHub**](https://github.com/jirachotpi)

---

## กระบวนการวิเคราะห์ดวงตาและลำดับเวลาความเหนื่อยล้า

### 1. การคำนวณค่า Eye Aspect Ratio (EAR)

ระบบดึงจุดพิกัดรอบดวงตาข้างละ 6 จุดจากโครงข่ายใบหน้า MediaPipe ได้แก่ ตาซ้าย `[362, 385, 387, 263, 373, 380]` และตาขวา `[33, 160, 158, 133, 153, 144]` มาคำนวณสัดส่วนระยะเปิดเปลือกตาแนวตั้งเทียบกับความกว้างดวงตาแนวนอน

$$\text{EAR} = \frac{\lVert p_2 - p_6 \rVert_2 + \lVert p_3 - p_5 \rVert_2}{2 \, \lVert p_1 - p_4 \rVert_2}, \qquad \overline{\text{EAR}} = \frac{\text{EAR}_{\text{left}} + \text{EAR}_{\text{right}}}{2}$$

### 2. เกณฑ์ตัดสินใจเชิงเวลา (Temporal Fatigue State Machine)

| สถานะความเสี่ยง | เงื่อนไขการตรวจจับ (ค่าเริ่มต้น) | การตอบสนองของระบบ |
| :--- | :--- | :--- |
| **ปกติ (`Safe`)** | $\overline{\text{EAR}} \ge 0.21$ และกะพริบตาตามจังหวะปกติ | แสดงสถานะสีเขียวและนับเวลาขับขี่ต่อเนื่อง |
| **กะพริบตาช้า (`Long Blink`)** | $\overline{\text{EAR}} < 0.21$ ต่อเนื่องตั้งแต่ $0.4$ วินาที | เปลี่ยนป้ายสถานะเป็นสีเหลืองเพื่อเตือนล่วงหน้า |
| **เริ่มวูบ (`drowsy`)** | $\overline{\text{EAR}} < 0.21$ ต่อเนื่องตั้งแต่ $1.5$ วินาที | ส่งเสียงเตือนสีส้ม บวกยอดวูบสะสม และบันทึกเหตุการณ์ลงฐานข้อมูล |
| **หลับใน (`deep_sleep`)** | $\overline{\text{EAR}} < 0.21$ ต่อเนื่องตั้งแต่ $3.0$ วินาที | เปิดไซเรนฉุกเฉินสีแดงต่อเนื่องและบันทึกเหตุการณ์วิกฤต |
| **ตาค้าง (`staring`)** | ไม่กะพริบตาเลย ($\overline{\text{EAR}} \ge 0.21$) นานเกิน $8.0$ วินาที | แจ้งเตือนภาวะเหม่อลอยขณะขับทางไกล (Highway Hypnosis) |
| **ล็อกเตือนเมื่อวูบสะสม** | เริ่มวูบครบ $5$ ครั้งภายในหน้าต่างเวลา $60$ วินาที | แสดงหน้าต่างเตือนเต็มจอ และปลดล็อกแบบ **Hands-free** เมื่อลืมตาค้างครบ $3.0$ วินาที |

```mermaid
flowchart LR
    A["กล้อง Webcam / โหมดจำลองสัญญาณ"] --> B["MediaPipe FaceMesh 478 จุด\n(WebGL/WASM บนเบราว์เซอร์ หรือ FastAPI)"]
    B --> C["คำนวณค่า EAR รอบดวงตา\nซ้ายและขวาข้างละ 6 จุด"]
    C --> D["Temporal Fatigue\nState Machine"]
    D -->|เริ่มวูบ / วิกฤต| E["ไซเรนเตือนในห้องโดยสาร &\nปลดล็อกเมื่อลืมตาครบ 3 วินาที"]
    D -->|REST + JWT| F["FastAPI + MongoDB\nแดชบอร์ดสถิติผู้ขับขี่และแอดมิน"]
```

---

## โครงสร้างหน้าเว็บและสิทธิ์การใช้งาน

| เส้นทาง (Route) | โมดูล | หน้าที่หลัก | สิทธิ์เข้าถึง |
| :--- | :--- | :--- | :---: |
| `/` | **หน้าแรก (Landing Portal)** | แนะนำสถาปัตยกรรม ปุ่มเข้าโหมดทดลองคลิกเดียว และปุ่มสลับภาษา `EN / TH` | สาธารณะ |
| `/login` · `/register` | **ระบบยืนยันตัวตน** | เข้าสู่ระบบด้วย JWT Bearer Token สมัครบัญชีผู้ขับขี่ และทางลัดเข้าโหมดสาธิต | สาธารณะ |
| `/camera` | **กล้องวิเคราะห์ใบหน้าสด** | ประมวลผล MediaPipe บนเบราว์เซอร์ โหมดจำลองสัญญาณ EAR และปลดล็อกเสียงเตือนด้วยสายตา | ผู้ขับขี่ |
| `/dashboard` | **แดชบอร์ดตามบทบาท** | กราฟความเสี่ยง 7 วัน / รายเดือน / รายปีสำหรับผู้ขับขี่ และหน้าภาพรวมทั้งระบบสำหรับแอดมิน | ผู้ขับขี่ / แอดมิน |
| `/history` | **ประวัติเหตุการณ์รายบุคคล** | กรองข้อมูลตามช่วงวันที่ ดูค่า EAR ย้อนหลัง และกราฟแท่งเปรียบเทียบรายวัน | ผู้ขับขี่ |
| `/profile` | **ข้อมูลบัญชีและการตั้งค่า** | แก้ไขข้อมูลสังกัดขนส่ง เปลี่ยนรหัสผ่าน และตั้งค่าการแจ้งเตือน | ผู้ขับขี่ |
| `/admin/analytics` | **กราฟวิเคราะห์ระดับฟลีต** | สรุปแนวโน้มอาการเริ่มวูบ หลับใน และตาค้างของผู้ขับขี่ทั้งหมดในระบบ | แอดมิน |
| `/admin/users` | **จัดการบัญชีผู้ใช้งาน** | ค้นหารายชื่อ ระงับหรือคืนสิทธิ์บัญชี และลบข้อมูลพร้อมประวัติที่เกี่ยวข้อง | แอดมิน |
| `/admin/config` | **ตั้งค่าพารามิเตอร์ AI** | ปรับค่า `ear_threshold`, `drowsy_time`, `sleep_time` และ `staring_time` แบบเรียลไทม์ | แอดมิน |

---

## ตัวอย่างหน้าจอการใช้งาน

### 1. หน้าแรกและทางลัดเข้าโหมดทดลองใช้งาน (`/`)
<div align="center">
  <img src="docs/assets/web_landing.png" alt="Landing Page" width="92%" />
</div>

### 2. คอนโซลภาพรวมความปลอดภัยและกราฟแนวโน้มทั้งระบบ (`/dashboard` & `/admin/analytics`)
<div align="center">
  <img src="docs/assets/web_admin_console.png" alt="Fleet Safety Console" width="48%" />
  <img src="docs/assets/web_admin_analytics.png" alt="Fleet Risk Analytics" width="48%" />
</div>

### 3. ประวัติเหตุการณ์ของผู้ขับขี่และหน้าปรับจูนความไว AI (`/history` & `/admin/config`)
<div align="center">
  <img src="docs/assets/web_driver_history.png" alt="Driver Event History" width="48%" />
  <img src="docs/assets/web_admin_config.png" alt="AI Threshold Configuration" width="48%" />
</div>

---

## โครงสร้างโฟลเดอร์โปรเจกต์

```text
SE4AI_drowsiness-project/
├── backend/                        # FastAPI + MediaPipe FaceMesh + Motor MongoDB + JWT RBAC
│   ├── app/
│   │   ├── models/models.py        # โครงสร้างข้อมูล Pydantic (UserRegister, UserLogin, LogEntry)
│   │   ├── routers/                # auth.py, detection.py, logs.py, admin.py
│   │   ├── services/ai_service.py  # โมดูลคำนวณ MediaPipe FaceMesh และค่า EAR ฝั่งเซิร์ฟเวอร์
│   │   └── database.py             # ตัวจัดการเชื่อมต่อฐานข้อมูล AsyncIOMotorClient
│   ├── Dockerfile                  # คอนเทนเนอร์ Python 3.11-slim สำหรับรันระบบหลังบ้าน
│   ├── main.py                     # จุดเริ่มต้นแอป FastAPI ตั้งค่า CORS และ /api/health
│   └── requirements.txt            # รายการไลบรารี Python
├── frontend/                       # React 19 + Vite 7 + Tailwind CSS v4 + Recharts
│   ├── src/
│   │   ├── components/             # Navbar, AdminSidebar, Footer
│   │   ├── i18n/LanguageContext.jsx# ระบบสลับภาษา EN / TH เต็มรูปแบบ
│   │   ├── lib/faceMeshEngine.js   # ประมวลผล MediaPipe FaceLandmarker บนเบราว์เซอร์
│   │   ├── lib/demoStore.js        # คลังข้อมูลจำลองสำหรับโหมดทดลอง Driver และ Admin
│   │   └── pages/                  # หน้ากล้อง แดชบอร์ด ประวัติ โปรไฟล์ และหน้าผู้ดูแลระบบ
│   ├── Dockerfile                  # Multi-stage Node 20 build + Nginx สำหรับ SPA
│   └── vercel.json                 # ตั้งค่า Rewrite เส้นทางหน้าเว็บสำหรับ Vercel
├── docs/assets/                    # ภาพตัวอย่างหน้าจอระบบ
├── docker-compose.yml              # รันครบทั้งระบบในคำสั่งเดียว (MongoDB 7 + FastAPI + Frontend)
├── .env.example                    # ตัวอย่างไฟล์ตั้งค่าตัวแปรสภาพแวดล้อม
├── README.md                       # เอกสารภาษาอังกฤษ
└── README.th.md                    # เอกสารภาษาไทย
```

---

## วิธีติดตั้งและรันระบบในเครื่อง

### วิธีที่ 1 — รันผ่าน Docker Compose (แนะนำ)

```bash
cp .env.example .env
docker compose up --build
```

- **หน้าเว็บแอปพลิเคชัน:** `http://localhost:5173`
- **เอกสาร API (Swagger UI):** `http://localhost:8000/docs`

### วิธีที่ 2 — รันแยกฝั่ง Backend และ Frontend

```bash
# Terminal 1 — ฝั่ง Backend (Python 3.11)
cd backend
python -m venv venv
# Windows: .\venv\Scripts\activate | macOS/Linux: source venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000

# Terminal 2 — ฝั่ง Frontend (Node.js 20+)
cd frontend
npm install
npm run dev
```

---

## ที่มาของโปรเจกต์และช่องทางติดต่อ

พัฒนาขึ้นจากโปรเจกต์วิศวกรรมซอฟต์แวร์สำหรับระบบปัญญาประดิษฐ์ (**Software Engineering for AI — SE4AI**) และต่อยอดสถาปัตยกรรมให้รองรับการรันโมเดล `FaceLandmarker` บนเบราว์เซอร์ ระบบจำลองสัญญาณชีวมาตร และการแสดงผลสองภาษาสำหรับจัดแสดงในแฟ้มสะสมผลงาน

- **แฟ้มสะสมผลงานทั้งหมด:** [Jirachot Pimpalia (`@jirachotpi`)](https://github.com/jirachotpi)
- **อีเมลติดต่อ:** [jirachot.pim@gmail.com](mailto:jirachot.pim@gmail.com)

---

**Copyright © 2026 Jirachot Pimpalia และผู้ร่วมพัฒนาโปรเจกต์ SE4AI** ซอร์สโค้ดเผยแพร่ภายใต้ [MIT License](LICENSE)

การตรวจจับจุดบนใบหน้าใช้ [MediaPipe](https://github.com/google-ai-edge/mediapipe) ของ Google ซึ่งใช้ license Apache-2.0 ของตัวเอง
