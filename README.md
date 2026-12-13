# HEALTHY GROWTH

Healthy Growth, an **AI-Powered Home Gym Companion**, is a locally hosted web application that combines a modular **Python (Flask + NumPy + OpenCV)** backend with a per-page **JavaScript / HTML** mobile interface to coach home workouts through *computer vision* and *voice commands*.

It is an **AI-driven workout assistant** that lets users perform *Squats*, *Jumping Jacks*, and *Push-Ups* safely at home while tracking posture accuracy, joint angles, repetitions, and facial expressions in real time—directly from a laptop webcam or a smartphone browser over local Wi-Fi.

The program also gamifies daily exercise consistency through three body attributes (*Vitality*, *Agility*, *Strength*) and a four-tier progression ladder (*Beginner*, *Active*, *Fit*, and *Athlete*).

```text
██╗  ██╗███████╗ █████╗ ██╗  ████████╗██╗  ██╗██╗   ██╗     ██████╗ ██████╗  ██████╗ ██╗    ██╗████████╗██╗  ██╗
██║  ██║██╔════╝██╔══██╗██║  ╚══██╔══╝██║  ██║╚██╗ ██╔╝    ██╔════╝ ██╔══██╗██╔═══██╗██║    ██║╚══██╔══╝██║  ██║
███████║█████╗  ███████║██║     ██║   ███████║ ╚████╔╝     ██║  ███╗██████╔╝██║   ██║██║ █╗ ██║   ██║   ███████║
██╔══██║██╔══╝  ██╔══██║██║     ██║   ██╔══██║  ╚██╔╝      ██║   ██║██╔══██╗██║   ██║██║███╗██║   ██║   ██╔══██║
██║  ██║███████╗██║  ██║███████╗██║   ██║  ██║   ██║       ╚██████╔╝██║  ██║╚██████╔╝╚███╔███╔╝   ██║   ██║  ██║
╚═╝  ╚═╝╚══════╝╚═╝  ╚═╝╚══════╝╚═╝   ╚═╝  ╚═╝   ╚═╝        ╚═════╝ ╚═╝  ╚═╝ ╚═════╝  ╚══╝╚══╝    ╚═╝   ╚═╝  ╚═╝
```

## Features

### Computer Vision & ML Posture Validation
- Real-time **body skeleton tracking** via MediaPipe Pose combined with trigonometric joint-angle calculation in Python (`math.atan2`).
- Custom **PictoBlox Machine Learning Pose Classifier** trained on *1,913 real pose samples* (`93.83%` accuracy) to validate proper form.
	- Automatically locks repetition counting when `PosturSalah` is detected.
	- Gives immediate visual and spoken posture correction feedback.

### Speech Recognition & Audio Coaching (TTS)
- Hands-free Indonesian *voice command* control to switch exercises (*"Squat"*, *"Jumping Jack"*, *"Push Up"*), flip cameras (*"Balik Kamera"*), or finish and save workouts (*"Selesai"*).
- Toggleable Indonesian **Text-to-Speech (TTS)** coaching that announces rep counts, posture warnings, and end-of-session summaries.

### Facial Expression CNN & Gamification
- Live 7-class **Facial Expression Recognition** using OpenCV Haar Cascade (`haarcascade_frontalface_default.xml`) and a FER-2013 Deep CNN (`facial_expression_model_weights.h5`), adapted from [wedexyz/face-expresion](https://github.com/wedexyz/face-expresion).
	- Detects *senang*, *netral*, *kejutan*, *sedih*, *marah*, *takut*, and *menjijikkan*.
	- Awards a **+10 stamina bonus** when completing sessions in a fresh/positive state.
- **4-Tier Rank Progression** (`Beginner` → `Active` → `Fit` → `Athlete`) with daily 5-rep targets and session history.

## Design Decisions
This section covers the technical challenges and design decisions encountered throughout development.
The contents are purely educational for those who would like to build a similar AI fitness project or are curious about the architectural choices behind the system.

The program utilizes 4 types of AI:

| Type of AI | Model / Library | Role |
| --- | --- | --- |
| Joint Angle Pose Tracking (AI #1) | MediaPipe Pose + Python `math.atan2` | measures knee, elbow, and shoulder angles to count full `DOWN -> UP` reps |
| Machine Learning Pose Classifier (AI #2) | Custom PictoBlox Keras NN (`34 -> 1024 -> 4`) via `NumPy` | classifies posture (`Netral`, `SquatBenar`, `PushUpBenar`, `PosturSalah`) to block unsafe reps |
| Voice Command NLP (AI #3) | Web Speech API + Python Keyword Intent Parser | interprets spoken Indonesian/English workout commands hands-free |
| Facial Expression Recognition (AI #4) | OpenCV Haar Cascade + 7-Class FER-2013 CNN (`h5py` + `NumPy`) | locates the user's face and predicts 7 emotions to evaluate workout stamina |

The custom pose classifier in `python_backend/ai2_klasifikasi_postur_ml.py` was originally trained in the **PictoBlox Machine Learning Environment** for 50 epochs across 4 classes (`Netral`: 539, `SquatBenar`: 562, `PushUpBenar`: 399, `PosturSalah`: 413). Rather than depending on heavy runtime ML packages that lack prebuilt wheels on Python 3.14, the exported binary weights (`models/model.weights.bin`) are loaded directly with `NumPy` (`W1: 34x1024`, `b1: 1024`, `W2: 1024x4`). This produces mathematically identical predictions at **93.83% accuracy** in under *2 milliseconds* per frame.

Similarly, the 7-class facial expression CNN in `python_backend/ai4_ekspresi_wajah.py` (adapted from [wedexyz/face-expresion](https://github.com/wedexyz/face-expresion)) was originally built for legacy TensorFlow 1.15. By loading its 5 `Conv2D` layers and 3 `Dense` layers from `models/face_expression/facial_expression_model_weights.h5` via `h5py` and running vectorized `sliding_window_view` convolutions in `NumPy`, the exact same pretrained CNN runs cleanly on modern Python 3.14 in roughly *10 milliseconds* per face. A 3-frame `collections.deque` probability smoother is applied so live HUD labels stay stable without flickering.

*By design*, `ai2_klasifikasi_postur_ml.py` acts as a **safety gate** ahead of `ai1_hitung_repetisi.py`. Even if a user bends their knees or elbows past the angle threshold, the repetition state will not transition to `DOWN` whenever the ML model flags `PosturSalah` with `>= 55%` confidence.

To make the codebase easy to read and present, both ends of the application are split cleanly by responsibility: the backend separates each AI into its own Python module under `/python_backend`, while the frontend separates each screen (*Login*, *Dashboard*, *Latihan AI*, *Riwayat*) into dedicated HTML files under `/web_ui/pages` and JavaScript controllers under `/js_frontend`.

Because modern mobile browsers block `navigator.mediaDevices.getUserMedia` on plain `http://<LAN-IP>` addresses, `python_backend/server_utama.py` automatically launches **two servers simultaneously**: an HTTP server (`localhost:8080`) for immediate laptop access and a self-signed HTTPS server (`0.0.0.0:8443` via `cryptography`) so smartphones on the same Wi-Fi network can open the live camera seamlessly.

## Setup
The program requires Python 3.10 or later (tested on Python 3.14).

Setup can either be done manually, or by using the available *setup scripts* in the `/setup` directory:
- `setup.ps1` for Windows.
- `setup.sh` for Linux/macOS.

For manual setup, follow the steps below. Make sure to execute these within the **root of the repository**.

Install the packages in `requirements.txt`:
```shell
python -m pip install -r requirements.txt
```

Verify that both pretrained model directories exist inside `/models`:
- `models/model.weights.bin` & `models/model.json` (PictoBlox Pose Classifier)
- `models/face_expression/facial_expression_model_weights.h5` & `haarcascade_frontalface_default.xml` (OpenCV + FER-2013 Face Expression CNN)

Run the automated test suite to confirm all 4 AI modules and Flask routes pass:
```shell
python test/automatic_test.py
```

You should be all setup now.

## Usage

Before executing any scripts, you should be familiar with the project directory layout:
- `/python_backend` contains the Flask server (`server_utama.py`) and the 4 modular AI engines (`ai1` through `ai4`).
- `/web_ui` and `/js_frontend` contain the Clean Wellness UI separated cleanly per page (*Login*, *Dashboard*, *Latihan AI*, *Riwayat*).
- `/models` holds the exported PictoBlox Pose Classifier weights and the OpenCV + CNN Facial Expression weights.

![block_diagram.png](assets/block_diagram.png)

___
Running the main **Healthy Growth** server only requires executing `run_app.py` from the repository root as shown below:
```shell
py run_app.py
```
*(On Windows, you can also double-click `Buka_Healthy_Growth_App.bat`, or pass `--no-browser` if you do not want the browser tab to open automatically.)*

Once running, the terminal prints two ready-to-use links:
- **Laptop:** `http://localhost:8080`
- **Smartphone (Same Wi-Fi / Hotspot):** `https://<LAN-IP>:8443` *(accept the self-signed browser warning once to unlock mobile camera & microphone permissions)*

![app_ui_doc.png](assets/app_ui_doc.png)

![flowchart.png](assets/flowchart.png)

___
To verify all 4 AI modules, model weight loading, and Flask API endpoints automatically, run the bundled test runner:
```shell
py test/automatic_test.py
```

Individual test files can also be executed directly during development:
```shell
py test/test_ai1_repetisi.py
py test/test_ai2_postur_ml.py
py test/test_ai3_suara.py
py test/test_ai4_wajah.py
py test/test_server_api.py
```

### Training Documentation & Evaluation Proof

![pictoblox_ml_doc.png](assets/pictoblox_ml_doc.png)

![ml_evaluation.png](assets/ml_evaluation.png)
