from fastapi import APIRouter
from pydantic import BaseModel
from typing import List
import random

router = APIRouter(prefix="/memory", tags=["memory"])

class GenerateRequest(BaseModel):
    level: int

@router.post("/generate")
async def generate_memory(req: GenerateRequest):
    # Determine grid size based on level
    # Level 1: 4x3 (6 pairs)
    # Level 2: 4x4 (8 pairs)
    # Level 3: 5x4 (10 pairs)
    
    if req.level == 1:
        rows, cols = 3, 4
    elif req.level == 2:
        rows, cols = 4, 4
    else:
        rows, cols = 4, 5
        
    num_pairs = (rows * cols) // 2
    
    # Available icons (indices)
    icons = list(range(num_pairs))
    
    # Create pairs
    cards = icons + icons
    random.shuffle(cards)
    
    # Create grid
    grid = []
    for i in range(rows):
        grid.append(cards[i * cols : (i + 1) * cols])
        
    return {
        "grid": grid,
        "rows": rows,
        "cols": cols
    }
