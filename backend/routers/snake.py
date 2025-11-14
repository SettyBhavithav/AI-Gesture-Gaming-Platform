from fastapi import APIRouter
from pydantic import BaseModel
from typing import List, Dict
from backend.game_logic.snake_ai import SnakeAI

router = APIRouter(prefix="/snake", tags=["snake"])

class SnakeState(BaseModel):
    snake: List[Dict[str, int]] # [{"x": 5, "y": 5}, ...]
    food: Dict[str, int]
    rows: int
    cols: int

@router.post("/next-move")
async def get_next_move(state: SnakeState):
    ai = SnakeAI(state.rows, state.cols)
    move = ai.get_next_move(state.snake, state.food)
    return {"direction": move}
