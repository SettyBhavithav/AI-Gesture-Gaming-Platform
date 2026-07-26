import cv2
import mediapipe as mp
import numpy as np
import base64

class GestureEngine:
    def __init__(self):
        self.mp_hands = mp.solutions.hands
        self.hands = self.mp_hands.Hands(
            static_image_mode=False,
            max_num_hands=2,
            min_detection_confidence=0.5,
            min_tracking_confidence=0.5
        )
        self.mp_draw = mp.solutions.drawing_utils

    def process_frame(self, base64_image: str):
        # Decode base64
        try:
            encoded_data = base64_image.split(',')[1]
            nparr = np.frombuffer(base64.b64decode(encoded_data), np.uint8)
            img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        except Exception:
            return None

        if img is None:
            return None

        # Process
        img_rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
        results = self.hands.process(img_rgb)

        gestures = []
        
        if results.multi_hand_landmarks:
            for hand_landmarks in results.multi_hand_landmarks:
                # Simple logic mirror of client-side
                # Wrist: 0, IndexTip: 8, IndexPip: 6
                wrist = hand_landmarks.landmark[0]
                index_tip = hand_landmarks.landmark[8]
                index_pip = hand_landmarks.landmark[6]
                
                # Check extended
                # Note: y is inverted (0 top)
                # Distance check
                dist_tip = ((index_tip.x - wrist.x)**2 + (index_tip.y - wrist.y)**2)**0.5
                dist_pip = ((index_pip.x - wrist.x)**2 + (index_pip.y - wrist.y)**2)**0.5
                
                is_index_extended = dist_tip > dist_pip
                
                # Determine gesture
                gesture = "neutral"
                direction = None
                
                if is_index_extended:
                    gesture = "point"
                    dx = index_tip.x - wrist.x
                    dy = index_tip.y - wrist.y
                    if abs(dx) > abs(dy):
                        direction = "right" if dx > 0 else "left" # Camera mirror?
                        # If client sends mirrored image, this is correct.
                    else:
                        direction = "down" if dy > 0 else "up"
                
                gestures.append({
                    "type": gesture,
                    "direction": direction,
                    "landmarks": [[lm.x, lm.y, lm.z] for lm in hand_landmarks.landmark]
                })

        return gestures

# Rechecking MediaPipe Pose skeletal tracking and Fruit Ninja game module.
