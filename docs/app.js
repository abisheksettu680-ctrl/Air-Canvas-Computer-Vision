
import { HandLandmarker } from
    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0/vision_bundle.mjs";


// HTML Elements
const video = document.getElementById("webcam");
const canvas = document.getElementById("outputCanvas");

const ctx = canvas.getContext("2d");

const startButton = document.getElementById("startCameraBtn");
const clearButton = document.getElementById("clearBtn");
const saveButton = document.getElementById("saveBtn");

const statusText = document.getElementById("statusText");
const cameraPlaceholder = document.getElementById("cameraPlaceholder");

const colorButtons = document.querySelectorAll(".color-swatch");


// Application Variables
let handLandmarker = null;
let cameraStream = null;

let isRunning = false;
let animationFrameId = null;

let lastVideoTime = -1;

let previousGesture = "";
let previousPoint = null;

let currentColor = "#ff0000";


// Display status
function updateStatus(message) {

    if (statusText.textContent !== message) {
        statusText.textContent = message;
    }
}


// Initialize MediaPipe
async function initializeHandTracking() {

    if (handLandmarker) {
        return;
    }

    updateStatus("Loading MediaPipe Hand Tracking Model...");

    handLandmarker = await HandLandmarker.createFromOptions({

        baseOptions: {
            modelAssetPath:
                "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/latest/hand_landmarker.task"
        },

        runningMode: "VIDEO",

        numHands: 1,

        minHandDetectionConfidence: 0.6,
        minHandPresenceConfidence: 0.6,
        minTrackingConfidence: 0.6

    });

    console.log("MediaPipe initialized successfully!");
}


// Change drawing colour
function setColor(color) {

    currentColor = color;

    colorButtons.forEach(button => {

        button.classList.toggle(
            "active",
            button.dataset.color === color
        );

    });
}


// Cycle through colours
function changeColor() {

    const colors = Array.from(colorButtons);

    const currentIndex = colors.findIndex(
        button => button.dataset.color === currentColor
    );

    const nextIndex = (currentIndex + 1) % colors.length;

    setColor(colors[nextIndex].dataset.color);

    console.log("Color changed:", currentColor);
}


// Get finger positions
function getFingerStates(hand) {

    const tips = [8, 12, 16, 20];

    const pips = [6, 10, 14, 18];

    return tips.map((tip, index) => {

        return hand[tip].y < hand[pips[index]].y ? 1 : 0;

    });

}


// Identify hand gesture
function recognizeGesture(fingers) {

    if (fingers.every(value => value === 0)) {
        return "CLEAR";
    }

    if (fingers.every(value => value === 1)) {
        return "OPEN PALM";
    }

    if (fingers[0] === 1 &&
        fingers[1] === 1 &&
        fingers[2] === 0 &&
        fingers[3] === 0) {

        return "SELECT COLOR";
    }

    if (fingers[0] === 1 &&
        fingers[1] === 0 &&
        fingers[2] === 0 &&
        fingers[3] === 0) {

        return "DRAW";
    }

    return "IDLE";

}


// Clear drawing canvas
function clearCanvas() {

    ctx.clearRect(
        0,
        0,
        canvas.width,
        canvas.height
    );

    previousPoint = null;

    updateStatus("Canvas cleared!");
}


// Process detected hand
function processHand(hand) {

    const fingers = getFingerStates(hand);

    const gesture = recognizeGesture(fingers);

    // Change colour when gesture starts
    if (
        gesture === "SELECT COLOR" &&
        previousGesture !== "SELECT COLOR"
    ) {

        changeColor();

    }


    // Clear canvas once per fist gesture
    if (
        gesture === "CLEAR" &&
        previousGesture !== "CLEAR"
    ) {

        clearCanvas();

    }


    // Draw using index fingertip
    if (gesture === "DRAW") {

        const indexTip = hand[8];

        const x = (1 - indexTip.x) * canvas.width;

        const y = indexTip.y * canvas.height;

        const currentPoint = { x, y };

        ctx.strokeStyle = currentColor;
        ctx.lineWidth = 8;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        if (previousPoint) {

            ctx.beginPath();

            ctx.moveTo(
                previousPoint.x,
                previousPoint.y
            );

            ctx.lineTo(
                currentPoint.x,
                currentPoint.y
            );

            ctx.stroke();

        }

        // Draw fingertip indicator
        ctx.beginPath();

        ctx.arc(x, y, 5, 0, Math.PI * 2);

        ctx.fillStyle = currentColor;

        ctx.fill();

        previousPoint = currentPoint;

    } else {

        previousPoint = null;

    }


    // Update gesture
    previousGesture = gesture;

    updateStatus("Gesture: " + gesture);

}


// Main detection loop
function renderLoop() {

    if (!isRunning) {
        return;
    }

    if (
        video.readyState >= 2 &&
        video.currentTime !== lastVideoTime
    ) {

        lastVideoTime = video.currentTime;

        try {

            const results = handLandmarker.detectForVideo(
                video,
                performance.now()
            );

            if (results.landmarks && results.landmarks.length > 0) {

                const hand = results.landmarks[0];

                processHand(hand);

            } else {

                previousPoint = null;
                previousGesture = "";

                updateStatus("No hand detected. Show your hand.");

            }

        } catch (error) {

            console.error("Detection error:", error);

            updateStatus("Hand detection error.");

        }

    }

    animationFrameId = requestAnimationFrame(renderLoop);

}


// Start webcam
async function startCamera() {

    startButton.disabled = true;

    try {

        await initializeHandTracking();

        updateStatus("Requesting webcam permission...");

        cameraStream = await navigator.mediaDevices.getUserMedia({

            video: {
                facingMode: "user",
                width: { ideal: 640 },
                height: { ideal: 480 }
            },

            audio: false

        });

        video.srcObject = cameraStream;

        if (video.readyState < 1) {

            await new Promise((resolve, reject) => {

                video.addEventListener(
                    "loadedmetadata",
                    resolve,
                    { once: true }
                );

                video.addEventListener(
                    "error",
                    () => reject(
                        new Error("Unable to load camera video.")
                    ),
                    { once: true }
                );

            });

        }

        await video.play();

        // Match canvas with camera size
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        cameraPlaceholder.style.display = "none";

        isRunning = true;

        previousPoint = null;
        previousGesture = "";
        lastVideoTime = -1;

        startButton.textContent = "Stop Camera";

        updateStatus("Camera started! Show your hand.");

        renderLoop();

        console.log("Camera started successfully!");

    } catch (error) {

        console.error(error);

        if (cameraStream) {

            cameraStream.getTracks().forEach(track => track.stop());

            cameraStream = null;

        }

        video.srcObject = null;

        cameraPlaceholder.style.display = "flex";

        updateStatus("Error: " + error.message);

    } finally {

        startButton.disabled = false;

    }

}


// Stop webcam
function stopCamera() {

    isRunning = false;

    if (animationFrameId !== null) {

        cancelAnimationFrame(animationFrameId);

        animationFrameId = null;

    }

    if (cameraStream) {

        cameraStream.getTracks().forEach(track => track.stop());

        cameraStream = null;

    }

    video.pause();

    video.srcObject = null;

    cameraPlaceholder.style.display = "flex";

    startButton.textContent = "Start Camera";

    previousPoint = null;
    previousGesture = "";

    updateStatus("Camera stopped.");

}


// Start / Stop button
startButton.addEventListener("click", async () => {

    if (isRunning) {

        stopCamera();

    } else {

        await startCamera();

    }

});


// Clear button
clearButton.addEventListener("click", clearCanvas);


// Colour selection buttons
colorButtons.forEach(button => {

    button.addEventListener("click", () => {

        setColor(button.dataset.color);

    });

});


// Save drawing as PNG
saveButton.addEventListener("click", () => {

    if (!canvas.width || !canvas.height) {

        updateStatus("Start camera before saving.");

        return;

    }

    const downloadCanvas = document.createElement("canvas");

    downloadCanvas.width = canvas.width;
    downloadCanvas.height = canvas.height;

    const downloadContext = downloadCanvas.getContext("2d");

    // White background
    downloadContext.fillStyle = "#ffffff";

    downloadContext.fillRect(
        0,
        0,
        downloadCanvas.width,
        downloadCanvas.height
    );

    // Copy drawing
    downloadContext.drawImage(canvas, 0, 0);

    // Download PNG
    const link = document.createElement("a");

    link.download = "air-canvas-drawing.png";

    link.href = downloadCanvas.toDataURL("image/png");

    link.click();

    updateStatus("Drawing saved successfully!");

});


// Set initial colour
setColor(currentColor);
