

import cv2
from gesture import GestureDetector
import mediapipe as mp


class HandTracker:

    def __init__(self):

        BaseOptions = mp.tasks.BaseOptions
        HandLandmarker = mp.tasks.vision.HandLandmarker
        HandLandmarkerOptions = mp.tasks.vision.HandLandmarkerOptions
        RunningMode = mp.tasks.vision.RunningMode

        options = HandLandmarkerOptions(
            base_options=BaseOptions(
                model_asset_path="hand_landmarker.task"
            ),
            running_mode=RunningMode.VIDEO,
            num_hands=1,
            min_hand_detection_confidence=0.7,
            min_tracking_confidence=0.7
        )

        self.detector = HandLandmarker.create_from_options(options)

        self.connections = [
            (0, 1), (1, 2), (2, 3), (3, 4),
            (0, 5), (5, 6), (6, 7), (7, 8),
            (5, 9), (9, 10), (10, 11), (11, 12),
            (9, 13), (13, 14), (14, 15), (15, 16),
            (13, 17), (17, 18), (18, 19), (19, 20),
            (0, 17)
        ]

    def detect_hands(self, frame, timestamp_ms):

        rgb_frame = cv2.cvtColor(
            frame, cv2.COLOR_BGR2RGB
        )

        mp_image = mp.Image(
            image_format=mp.ImageFormat.SRGB,
            data=rgb_frame
        )

        results = self.detector.detect_for_video(
            mp_image, timestamp_ms
        )

        if results.hand_landmarks:

            for hand in results.hand_landmarks:

                h, w, _ = frame.shape
                points = []

                for landmark in hand:
                    x = int(landmark.x * w)
                    y = int(landmark.y * h)
                    points.append((x, y))

                for start, end in self.connections:
                    cv2.line(
                        frame,
                        points[start],
                        points[end],
                        (0, 255, 0),
                        2
                    )

                for point in points:
                    cv2.circle(
                        frame, point, 5,
                        (255, 0, 255), -1
                    )

        return frame, results

    def close(self):
        self.detector.close()
        self.gesture_detector = GestureDetector()
        
