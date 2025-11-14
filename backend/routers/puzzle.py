from fastapi import APIRouter
from pydantic import BaseModel
from typing import List
import random

router = APIRouter(prefix="/puzzle", tags=["puzzle"])

class GenerateRequest(BaseModel):
    size: int # 3, 4, 5

@router.post("/generate")
async def generate_puzzle(req: GenerateRequest):
    size = req.size
    tiles = list(range(1, size * size)) + [0] # 0 is empty
    
    # Shuffle until solvable
    while True:
        random.shuffle(tiles)
        if is_solvable(tiles, size):
            break
            
    # Convert to 2D grid
    grid = []
    for i in range(size):
        grid.append(tiles[i * size : (i + 1) * size])
        
    return {"grid": grid}

def is_solvable(tiles: List[int], size: int) -> bool:
    inversions = 0
    flat_tiles = [t for t in tiles if t != 0]
    
    for i in range(len(flat_tiles)):
        for j in range(i + 1, len(flat_tiles)):
            if flat_tiles[i] > flat_tiles[j]:
                inversions += 1
                
    if size % 2 != 0:
        return inversions % 2 == 0
    else:
        empty_index = tiles.index(0)
        empty_row_from_bottom = size - (empty_index // size)
        
        if empty_row_from_bottom % 2 != 0:
            return inversions % 2 == 0
        else:
            return inversions % 2 != 0
