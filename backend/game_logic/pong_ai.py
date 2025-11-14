import random

class PongAI:
    def __init__(self, table_width: int = 800, table_height: int = 600, paddle_height: int = 100):
        self.width = table_width
        self.height = table_height
        self.paddle_height = paddle_height
        self.prediction_error = 0  # Can be used to make AI imperfect

    def predict_landing(self, ball_x: float, ball_y: float, vel_x: float, vel_y: float, ai_x: float) -> float:
        """
        Predicts the y-coordinate where the ball will cross the AI's x-plane.
        """
        # If ball is moving away from AI (assuming AI is on the right), return center
        # Adjust logic based on which side AI is. Let's assume AI is on the RIGHT (x = width - padding)
        if vel_x <= 0:
            return self.height / 2

        # Time until ball reaches AI x-coordinate
        # distance = speed * time  =>  time = distance / speed
        dist_x = ai_x - ball_x
        if dist_x <= 0:
            return ball_y # Already passed

        time_to_reach = dist_x / vel_x

        # Calculate y position after that time
        # y_final = y_initial + vel_y * time
        pred_y = ball_y + (vel_y * time_to_reach)

        # Handle bounces off top and bottom walls
        # We can simulate bounces by "folding" the coordinate space
        # If y < 0, it bounces. If y > height, it bounces.
        
        # Effective height for bouncing (center of ball usually, but let's simplify to full height)
        # Using modulo arithmetic for infinite bouncing simulation
        
        # Normalize y relative to bounces
        # This is a simplified "ping pong" math trick
        # 1. How many full table heights does it travel?
        
        while pred_y < 0 or pred_y > self.height:
            if pred_y < 0:
                pred_y = -pred_y # Bounce off top
            elif pred_y > self.height:
                pred_y = 2 * self.height - pred_y # Bounce off bottom
                
        # Add some randomness/error so it's not unbeatable
        # error = random.uniform(-self.prediction_error, self.prediction_error)
        return pred_y

    def get_move(self, ai_y: float, target_y: float) -> str:
        """
        Determines if AI should move UP, DOWN, or STAY to reach target_y.
        """
        # Center of paddle
        paddle_center = ai_y + self.paddle_height / 2
        
        dead_zone = 10 # Don't jitter if close enough
        
        if paddle_center < target_y - dead_zone:
            return "down"
        elif paddle_center > target_y + dead_zone:
            return "up"
        else:
            return "stay"
