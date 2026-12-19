


import cv2
import time
import os

from datetime import datetime

from hand_tracking import HandTracker
from gesture import GestureDetector
from drawing import AirDrawing


# Create screenshots folder
os.makedirs("assets/screenshots", exist_ok=True)


# Start webcam
cap = cv2.VideoCapture(0)

if not cap.isOpened():
    print("Webcam not detected!")
    exit()


# Create objects
tracker = HandTracker()
gesture_detector = GestureDetector()
drawing = AirDrawing()

start_time = time.monotonic()

print("Air Canvas Started!")


try:

    while True:

        success, frame = cap.read()

        if not success:
            break

        frame = cv2.flip(frame, 1)

        timestamp_ms = int(
            (time.monotonic() - start_time) * 1000
        )

        # Hand detection
        frame, results = tracker.detect_hands(
            frame, timestamp_ms
        )

        gesture = "IDLE"

        # Gesture recognition
        if results.hand_landmarks:

            hand = results.hand_landmarks[0]

            fingers = gesture_detector.get_fingers(
                hand
            )

            gesture = gesture_detector.recognize_gesture(
                fingers
            )

        # Air drawing
        frame = drawing.update(
            frame,
            results,
            gesture
        )

        # Instructions
        cv2.putText(
            frame,
            "S: SAVE DRAWING | Q: QUIT",
            (30, frame.shape[0] - 25),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.6,
            (255, 255, 255),
            2
        )

        cv2.imshow("AIR CANVAS", frame)

        key = cv2.waitKey(1) & 0xFF

        # Save drawing
        if key == ord('s'):

            filename = (
                "assets/screenshots/air_canvas_"
                + datetime.now().strftime("%Y%m%d_%H%M%S")
                + ".png"
            )

            # Change empty black background to white
            saved_image = drawing.canvas.copy()

            mask = cv2.cvtColor(
                saved_image,
                cv2.COLOR_BGR2GRAY
            ) == 0

            saved_image[mask] = (255, 255, 255)

            cv2.imwrite(filename, saved_image)

            print("Drawing saved:", filename)

        # Quit
        if key == ord('q'):
            break


finally:

    cap.release()
    tracker.close()
    cv2.destroyAllWindows()

    print("Air Canvas Closed!")


