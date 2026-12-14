// Everything the site says lives here, so the 3D world and the Classic view never drift apart.

export const profile = {
  name: "Sarthak Lamba",
  short: "Sarthak",
  logo: "sarthak.py()",
  role: "Backend & Full-Stack Engineer with AI",
  tagline: "From napkin sketch to running in production.",
  intro:
    "I build software end to end: the AI, the app, the backend, and the servers it runs on. One person, from the first sketch to the systemd unit.",
  location: "India · IST (UTC+5:30)",
  availability: "Open to remote roles and visa-sponsored relocation",
  email: "sarthaksnh5@gmail.com",
  phone: "+91 90563 17518",
  phoneHref: "tel:+919056317518",
  whatsapp: "https://wa.me/919056317518",
  github: "https://github.com/sarthaksnh5",
  linkedin: "https://www.linkedin.com/in/sarthak-lamba-027484157/",
  pypi: "https://pypi.org/user/sarthaksnh5/",
  resumePdf: "/Sarthak_Lamba_Resume.pdf",
};

export const proof = [
  { value: "4 yrs", label: "shipping production software" },
  { value: "18,000+", label: "API requests a minute, scaled" },
  { value: "~55,000", label: "live cameras on one platform" },
  { value: "5", label: "open-source packages on PyPI" },
  { value: "99.95%", label: "uptime through major releases" },
];

export const story = {
  title: "The short version",
  paragraphs: [
    "I started building government software at NITI Aayog while I was still in college, automating the data behind a nationwide school programme.",
    "At Dassault Systèmes I learned what scale feels like: APIs at 18,000+ requests a minute, latency cut from 420 ms to 120 ms, and zero-downtime deploys.",
    "Now I ship whole platforms at Gladminds, lead a small team on a geospatial incident system, maintain five open-source Python packages, and wrote KafkaHook, a webhook engine in Go.",
    "The thread through all of it: I own the whole thing. Schema, queue, AI layer, deploy, and the unit it runs under.",
  ],
};

export type Job = {
  id: string;
  company: string;
  role: string;
  period: string;
  place: string;
  points: string[];
};

export const jobs: Job[] = [
  {
    id: "niti",
    company: "NITI Aayog (Government of India)",
    role: "Software Development Intern",
    period: "Jun 2020 – Jun 2022 · alongside my degree",
    place: "Delhi",
    points: [
      "Built and maintained full-stack apps for nationwide education programmes.",
      "Automated school-data ingestion for the Atal programme dashboard, saving ~10 hours a week.",
      "Prototyped an AI chatbot that handled ~32% of incoming questions on its own.",
    ],
  },
  {
    id: "dassault",
    company: "Dassault Systèmes",
    role: "Software Developer",
    period: "Aug 2022 – May 2024",
    place: "Pune",
    points: [
      "Django APIs and data pipelines scaling to 18,000+ requests a minute.",
      "Cut critical endpoint latency from 420 ms to 120 ms (~71%) with caching and query work.",
      "Autoscaling and zero-downtime deploys holding 99.95% uptime.",
      "Anomaly detection and OpenAI-powered article recommendations, surfaced in React dashboards.",
    ],
  },
  {
    id: "gladminds",
    company: "Gladminds Solutions",
    role: "Full Stack Developer",
    period: "May 2024 – present",
    place: "Bangalore (remote)",
    points: [
      "Shipped 12 core modules of an aftermarket platform on Django and Vue/Nuxt.",
      "Event-driven processing with Kafka and webhooks raised throughput by ~35%.",
      "LLM pipelines for support recommendations, removing ~12 hours a week of manual triage.",
      "Rebuilt bulk coupon generation on a ~200K-row table to remove a hard scaling ceiling.",
      "Run the stack myself: nginx, Gunicorn, Docker Compose and MinIO on VPS.",
    ],
  },
];

export const openSource = [
  {
    name: "KafkaHook",
    url: "https://github.com/sarthaksnh5/kafkahook",
    what: "Self-hosted webhook delivery engine. Go engine, Apache Kafka transport, React operator dashboard. At-least-once delivery, retries and dead-lettering without a webhook SaaS.",
  },
  {
    name: "django-machine-auth",
    url: "https://github.com/sarthaksnh5/django_machine_auth",
    what: "Machine-to-machine API key authentication for Django and DRF.",
  },
  {
    name: "django-permission-engine",
    url: "https://github.com/sarthaksnh5/django_permission_engine",
    what: "One registry for every permission in a Django project.",
  },
  {
    name: "django-blackbox",
    url: "https://github.com/sarthaksnh5/django_blackbox",
    what: "Captures 5xx errors with traceable incident IDs.",
  },
  {
    name: "WhatsApp Cloud API + gift-card clients",
    url: "https://pypi.org/user/sarthaksnh5/",
    what: "Two more published Python clients, bringing the total to five packages on PyPI.",
  },
];

export const skills = [
  { area: "AI / ML", items: ["OpenAI API", "LLM pipelines", "RAG", "Predictive models", "Anomaly detection", "OpenCV"] },
  { area: "Backend", items: ["Python", "Django & DRF", "FastAPI", "Flask", "Celery", "Go", "Node.js"] },
  { area: "Frontend & mobile", items: ["React", "Next.js", "Vue / Nuxt", "React Native", "Flutter"] },
  { area: "Data & messaging", items: ["PostgreSQL", "PostGIS", "Redis", "Apache Kafka", "MongoDB"] },
  { area: "Infrastructure", items: ["Docker", "nginx", "Gunicorn", "systemd", "AWS", "MinIO", "CI/CD"] },
];

export const education = "B.E. Computer Science · Chandigarh College of Engineering and Technology · 2022";

export type Repo = { name: string; url: string; what: string };

export type Service = {
  id: string;
  name: string;
  hook: string;
  what: string;
  youGet: string[];
  proof: string;
  timeline: string;
  built: Repo[]; // real public repos that show this service
};

export const services: Service[] = [
  {
    id: "ai",
    name: "AI Agents & Automations",
    hook: "Your hardest-working employee never sleeps.",
    what: "Chatbots that actually answer, support triage, document Q&A over your own files, WhatsApp and email bots, and workflows that run themselves.",
    youGet: ["An agent wired into your tools and data", "Guardrails and logs so you can trust it", "A dashboard to see what it did"],
    proof: "My LLM triage removed ~12 hours a week of manual work; an earlier chatbot answered ~32% of questions on its own.",
    timeline: "Typical first version: 2–4 weeks",
    built: [
      { name: "Spur AI chat agent", url: "https://github.com/sarthaksnh5/Scalable-Chat-Widget", what: "Live support chat with an LLM, React + Node + Postgres" },
      { name: "YOLO vehicle tracker", url: "https://github.com/sarthaksnh5/Vehicle-Tracker-YOLO", what: "Detects and tracks vehicles in video with YOLOv8 + ByteTrack" },
      { name: "Mudra detection", url: "https://github.com/sarthaksnh5/Mudras-Detection-Web-Application", what: "Upload a photo or video, a trained model names the hand gesture" },
      { name: "Price prediction", url: "https://github.com/sarthaksnh5/Price-Prediciton-Framework", what: "Price elasticity and revenue scenarios from real sales data" },
    ],
  },
  {
    id: "web",
    name: "Web Apps & SaaS",
    hook: "Your product, fully built.",
    what: "Dashboards, portals, marketplaces and internal tools, with logins, payments and admin panels included.",
    youGet: ["React or Vue front end", "Django or FastAPI back end", "Deployed, with your own accounts"],
    proof: "12 core modules shipped on a live aftermarket platform.",
    timeline: "Typical MVP: 4–8 weeks",
    built: [
      { name: "Zoom clone", url: "https://github.com/sarthaksnh5/zoom-clone", what: "Video meetings with recording and screen share, Next.js" },
      { name: "Quiz Hunt", url: "https://github.com/sarthaksnh5/Django-Quiz-Hunt", what: "QR-powered quiz hunt with PIN login, built for live events" },
      { name: "Task manager", url: "https://github.com/sarthaksnh5/Task-Management-App", what: "Team task board in React + TypeScript" },
    ],
  },
  {
    id: "mobile",
    name: "Mobile Apps",
    hook: "In your customers' pockets.",
    what: "Android and iOS from one codebase, with offline mode, maps, notifications and store release handled.",
    youGet: ["One app, both stores", "Works on weak networks", "Same backend as your web app"],
    proof: "React Native and Flutter apps, including map-heavy field apps.",
    timeline: "Typical first release: 4–8 weeks",
    built: [
      { name: "Book Bridge", url: "https://github.com/sarthaksnh5/Book-Bridge", what: "React Native app to swap and lend books" },
      { name: "Reelearning", url: "https://github.com/sarthaksnh5/Reelearning-Applicaiton", what: "Short-video learning app in React Native" },
      { name: "Innovengers (MIT hackathon)", url: "https://github.com/sarthaksnh5/MIT-Hackathon-Submission---Innovengers", what: "Hackathon app built in a weekend, React Native" },
    ],
  },
  {
    id: "backend",
    name: "Backends, APIs & Integrations",
    hook: "Make your systems talk.",
    what: "APIs, payment and messaging integrations, webhooks, queues, and even hardware over TCP/IP.",
    youGet: ["Clean, documented APIs", "Retries and monitoring built in", "Integrations that don't drop data"],
    proof: "Wrote KafkaHook and five open-source Django packages; integrated industrial printers over TCP/IP.",
    timeline: "Typical integration: 1–3 weeks",
    built: [
      { name: "KafkaHook", url: "https://github.com/sarthaksnh5/kafkahook", what: "Self-hosted webhook delivery on Kafka, written in Go" },
      { name: "django-machine-auth", url: "https://github.com/sarthaksnh5/django_machine_auth", what: "Scoped API keys for Django REST Framework" },
      { name: "django-woohoo", url: "https://github.com/sarthaksnh5/django-woohoo", what: "Payout integration with token refresh and signed requests" },
      { name: "whatsapp_python", url: "https://github.com/sarthaksnh5/whatsapp_python", what: "WhatsApp Cloud API client on PyPI" },
    ],
  },
  {
    id: "maps",
    name: "Real-time, Maps & Data",
    hook: "See everything, live.",
    what: "Geospatial apps, live dashboards, video streaming and alerting on the data that matters.",
    youGet: ["Live maps and dashboards", "Alerts before things break", "Reports your team will read"],
    proof: "Architected a ~55,000-camera live streaming platform and a GPS incident platform with SLA routing.",
    timeline: "Typical first dashboard: 2–4 weeks",
    built: [
      { name: "YOLO vehicle tracker", url: "https://github.com/sarthaksnh5/Vehicle-Tracker-YOLO", what: "Real-time tracking with logs you can analyse" },
      { name: "Encoded image to map", url: "https://github.com/sarthaksnh5/Encoded-Image-to-Map", what: "Turns encoded image data into a map view" },
      { name: "Color map", url: "https://github.com/sarthaksnh5/Color-Map", what: "Image colour mapping with OpenCV" },
    ],
  },
  {
    id: "scale",
    name: "Rescue & Scale",
    hook: "Make it fast. Keep it up.",
    what: "Slow pages, crashing servers, scary deploys. I find the bottleneck and fix it, then make deploys boring.",
    youGet: ["A written diagnosis first", "Measured speed-ups", "Docker, CI/CD and monitoring"],
    proof: "Cut latency 420 ms → 120 ms, held 99.95% uptime, raised throughput ~35%.",
    timeline: "Typical audit + fixes: 1–3 weeks",
    built: [
      { name: "django-blackbox", url: "https://github.com/sarthaksnh5/django_blackbox", what: "Every 5xx captured with an incident ID you can trace" },
      { name: "django-permission-engine", url: "https://github.com/sarthaksnh5/django_permission_engine", what: "One registry for every permission, no drift" },
      { name: "Docker anomaly detection", url: "https://github.com/sarthaksnh5/Docker-Anamoly-Detection", what: "Spots unusual container behaviour" },
    ],
  },
];

export const notOnList = {
  name: "Not on the list?",
  hook: "If it runs on a computer, I can probably build it.",
  what: "Browser extensions, desktop tools, scrapers, IoT dashboards, internal scripts that save your team an afternoon a week. Tell me the idea.",
  built: [
    { name: "WallE helper robot", url: "https://github.com/sarthaksnh5/WallE---Helper-Robot", what: "ESP32 robot driven from a web page" },
    { name: "Blind stick + app", url: "https://github.com/sarthaksnh5/Blind-Stick-with-an-app", what: "Speech-guided stick linked to Google Maps" },
    { name: "Unity image server", url: "https://github.com/sarthaksnh5/Unity-Image-Server", what: "Unity scene that pulls textures from a Flask API" },
    { name: "Subway Surfers with your body", url: "https://github.com/sarthaksnh5/Subway-with-MediaPipe", what: "Play the game by moving, MediaPipe pose" },
  ],
};

export const process = [
  { step: "Share the idea", text: "A two-minute form, or just a message. Rough is fine." },
  { step: "Get a plan in 48 hours", text: "A short call if needed, then a one-page scope with a timeline." },
  { step: "Watch it get built", text: "Weekly demos of working software, not status reports." },
  { step: "Launch and own it", text: "Deployed and documented. The code and accounts are yours." },
];

export type CaseStudy = {
  slug: string;
  title: string;
  kind: string;
  problem: string;
  built: string[];
  result: string;
  stack: string;
};

export const caseStudies: CaseStudy[] = [
  {
    slug: "kafkahook",
    title: "KafkaHook",
    kind: "Open-source infrastructure",
    problem: "Teams sending webhooks either lose events when a receiver is down or pay for a hosted webhook service.",
    built: [
      "A delivery engine in Go that reads from Apache Kafka.",
      "Retries with backoff, dead-letter queues, and at-least-once delivery.",
      "A React/Vite dashboard for operators to inspect and replay deliveries.",
    ],
    result: "Self-hosted, language-agnostic webhook delivery with no SaaS dependency.",
    stack: "Go · Apache Kafka · React · Vite",
  },
  {
    slug: "incident-platform",
    title: "Geospatial incident platform",
    kind: "Lead developer, contract",
    problem: "Field incidents reported from phones needed to reach the right team fast, with deadlines that differ by severity.",
    built: [
      "GPS-tagged reports matched against a segmented road network.",
      "Automatic routing to the accountable team, with per-severity SLA windows and escalation.",
      "A shared Celery task layer with structured logs, backoff and an audit trail, across three servers.",
    ],
    result: "Incidents route themselves; overdue ones escalate without anyone chasing. I led a team of three.",
    stack: "Django · PostGIS · Celery · Redis · systemd",
  },
  {
    slug: "camera-streaming",
    title: "Live camera streaming at scale",
    kind: "Architecture",
    problem: "Tens of thousands of cameras needed to be viewable live, reliably, from one platform.",
    built: [
      "Architecture for ingesting and serving ~55,000 live camera feeds.",
      "Health monitoring so dead feeds are caught before anyone complains.",
    ],
    result: "One platform for ~55,000 cameras.",
    stack: "Python · streaming servers · Redis · Docker",
  },
  {
    slug: "ai-support-triage",
    title: "AI support triage",
    kind: "LLM in production",
    problem: "Support staff spent hours a week reading tickets just to decide what to do with them.",
    built: [
      "An LLM pipeline that reads each request and recommends the next step.",
      "Kafka-backed messaging so recommendations arrive in the tools staff already use.",
    ],
    result: "~12 hours a week of manual triage removed.",
    stack: "Django · OpenAI · Kafka · Vue",
  },
];

export const buildKinds = [
  "AI agent / automation",
  "Web app",
  "Mobile app",
  "Backend / integration",
  "Fix or scale something",
  "Not sure yet",
];
export const timelines = ["ASAP", "1–3 months", "Just exploring"];

// Hire me: everything public, by year. Shows range and that I never stopped building.
export const archive: { year: number; items: Repo[] }[] = [
  { year: 2026, items: [{ name: "django-permission-engine", url: "https://github.com/sarthaksnh5/django_permission_engine", what: "Declarative permissions for Django" }, { name: "django-machine-auth", url: "https://github.com/sarthaksnh5/django_machine_auth", what: "Scoped API keys" }, { name: "django-blackbox", url: "https://github.com/sarthaksnh5/django_blackbox", what: "Error capture with incident IDs" }, { name: "KafkaHook", url: "https://github.com/sarthaksnh5/kafkahook", what: "Webhook engine in Go" }] },
  { year: 2025, items: [{ name: "Spur AI chat agent", url: "https://github.com/sarthaksnh5/Scalable-Chat-Widget", what: "LLM support chat" }, { name: "Quiz Hunt", url: "https://github.com/sarthaksnh5/Django-Quiz-Hunt", what: "QR quiz events" }, { name: "YOLO vehicle tracker", url: "https://github.com/sarthaksnh5/Vehicle-Tracker-YOLO", what: "Computer vision" }, { name: "django-woohoo", url: "https://github.com/sarthaksnh5/django-woohoo", what: "Payout integration" }, { name: "Price prediction", url: "https://github.com/sarthaksnh5/Price-Prediciton-Framework", what: "Data science" }, { name: "Innovengers", url: "https://github.com/sarthaksnh5/MIT-Hackathon-Submission---Innovengers", what: "MIT hackathon app" }, { name: "whatsapp_python", url: "https://github.com/sarthaksnh5/whatsapp_python", what: "WhatsApp API client" }] },
  { year: 2024, items: [{ name: "Unity image server", url: "https://github.com/sarthaksnh5/Unity-Image-Server", what: "Unity + Flask" }, { name: "Mudra detection", url: "https://github.com/sarthaksnh5/Mudras-Detection-Web-Application", what: "ML gesture model" }, { name: "Reelearning", url: "https://github.com/sarthaksnh5/Reelearning-Applicaiton", what: "React Native" }, { name: "Zoom clone", url: "https://github.com/sarthaksnh5/zoom-clone", what: "Next.js video" }, { name: "Task manager", url: "https://github.com/sarthaksnh5/Task-Management-App", what: "React + TS" }] },
  { year: 2023, items: [{ name: "Book Bridge", url: "https://github.com/sarthaksnh5/Book-Bridge", what: "React Native" }, { name: "WallE helper robot", url: "https://github.com/sarthaksnh5/WallE---Helper-Robot", what: "ESP32 robotics" }, { name: "Subway with MediaPipe", url: "https://github.com/sarthaksnh5/Subway-with-MediaPipe", what: "Pose-controlled game" }, { name: "IoT medical server", url: "https://github.com/sarthaksnh5/IOT-Medical-Server", what: "Node IoT backend" }] },
  { year: 2022, items: [{ name: "Docker anomaly detection", url: "https://github.com/sarthaksnh5/Docker-Anamoly-Detection", what: "Ops + ML" }, { name: "Drone keyboard control", url: "https://github.com/sarthaksnh5/Drone-Keyboard-Control", what: "Drone from a keyboard" }, { name: "Virtual steering", url: "https://github.com/sarthaksnh5/Virtual-Steering-in-Opencv", what: "Steer games with your hands" }] },
  { year: 2021, items: [{ name: "Blender follows your hand", url: "https://github.com/sarthaksnh5/Blender-Follow-Hand-Movement", what: "Hand tracking drives 3D" }, { name: "Servo follows your hand", url: "https://github.com/sarthaksnh5/Hand-Followed-By-Servo-Motor", what: "Vision + hardware" }] },
  { year: 2019, items: [{ name: "Mouse by hand gesture", url: "https://github.com/sarthaksnh5/Controlling-Mouse-with-Hand-Gesture", what: "OpenCV" }, { name: "QR detection and tracking", url: "https://github.com/sarthaksnh5/QR-Code-detection-and-Tracking", what: "OpenCV" }, { name: "RFID logs with Wemos", url: "https://github.com/sarthaksnh5/RFID-with-wemos", what: "IoT" }] },
  { year: 2017, items: [{ name: "Blind stick + app", url: "https://github.com/sarthaksnh5/Blind-Stick-with-an-app", what: "Speech + maps" }, { name: "Bluetooth traffic light", url: "https://github.com/sarthaksnh5/Traffic-Light-controlled-by-Bluetooth-Curie", what: "Arduino 101" }] },
];
