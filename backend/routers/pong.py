from fastapi import APIRouter
from pydantic import BaseModel
from backend.game_logic.pong_ai import PongAI

router = APIRouter(prefix="/pong", tags=["pong"])

class AIMoveRequest(BaseModel):
    ball_x: float
    ball_y: float
    vel_x: float
    vel_y: float
    ai_x: float
    ai_y: float
    table_width: int
    table_height: int
    paddle_height: int

@router.post("/ai-move")
async def get_ai_move(req: AIMoveRequest):
    ai = PongAI(req.table_width, req.table_height, req.paddle_height)
    
    # Predict where ball will land
    target_y = ai.predict_landing(req.ball_x, req.ball_y, req.vel_x, req.vel_y, req.ai_x)
    
    # Decide move
    move = ai.get_move(req.ai_y, target_y)
    
    return {"move": move, "target_y": target_y}
