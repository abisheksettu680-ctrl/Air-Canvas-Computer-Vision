
import cv2
import numpy as np


class AirDrawing:

    def __init__(self):

        self.canvas = None

        # Drawing colours (BGR format)
        self.colors = [
            (255, 0, 0),    # Blue
            (0, 255, 0),    # Green
            (0, 0, 255),    # Red
            (0, 255, 255)   # Yellow
        ]

        self.color_names = [
            "BLUE", "GREEN", "RED", "YELLOW"
        ]

        self.color_index = 0
        self.previous_point = None
        self.previous_gesture = "IDLE"

    def update(self, frame, results, gesture):

        height, width, _ = frame.shape

        # Create canvas
        if self.canvas is None:
            self.canvas = np.zeros(
                (height, width, 3),
                dtype=np.uint8
            )

        # Check whether hand is detected
        if results.hand_landmarks:

            hand = results.hand_landmarks[0]

            # Get index finger tip
            index_tip = hand[8]

            x = int(index_tip.x * width)
            y = int(index_tip.y * height)

            current_point = (x, y)

            # DRAW
            if gesture == "DRAW":

                if self.previous_point is not None:

                    cv2.line(
                        self.canvas,
                        self.previous_point,
                        current_point,
                        self.colors[self.color_index],
                        8
                    )

                self.previous_point = current_point

                cv2.circle(
                    frame,
                    current_point,
                    10,
                    self.colors[self.color_index],
                    -1
                )

            else:
                self.previous_point = None

            # CHANGE COLOR
            if (
                gesture == "SELECT COLOR"
                and self.previous_gesture != "SELECT COLOR"
            ):

                self.color_index = (
                    self.color_index + 1
                ) % len(self.colors)

                print(
                    "Color:",
                    self.color_names[self.color_index]
                )

            # CLEAR CANVAS
            if (
                gesture == "CLEAR"
                and self.previous_gesture != "CLEAR"
            ):

                self.canvas[:] = 0
                print("Canvas Cleared!")

        else:
            self.previous_point = None

        self.previous_gesture = gesture

        # Combine camera and drawing canvas
        output = cv2.addWeighted(
            frame, 1,
            self.canvas, 1,
            0
        )

        # Display current colour
        cv2.putText(
            output,
            "COLOR: " + self.color_names[self.color_index],
            (30, 90),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.8,
            self.colors[self.color_index],
            2
        )

        return output
