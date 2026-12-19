

class GestureDetector:

    def get_fingers(self, hand):

        fingers = []

        # Detect four fingers (ignore thumb)
        finger_tips = [8, 12, 16, 20]
        finger_pips = [6, 10, 14, 18]

        for tip, pip in zip(finger_tips, finger_pips):

            if hand[tip].y < hand[pip].y:
                fingers.append(1)
            else:
                fingers.append(0)

        return fingers

    def recognize_gesture(self, fingers):

        if fingers == [1, 0, 0, 0]:
            return "DRAW"

        elif fingers == [1, 1, 0, 0]:
            return "SELECT COLOR"

        elif fingers == [1, 1, 1, 1]:
            return "OPEN PALM"

        elif fingers == [0, 0, 0, 0]:
            return "CLEAR"

        return "IDLE"

