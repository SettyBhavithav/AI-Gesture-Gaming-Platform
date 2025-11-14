from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Dict
from backend.game_logic.maze_solver import MazeGenerator, MazeSolver

router = APIRouter(prefix="/maze", tags=["maze"])

class GenerateRequest(BaseModel):
    rows: int
    cols: int

class SolveRequest(BaseModel):
    grid: List[List[int]]
    start: Dict[str, int] # {"x": 1, "y": 1}
    end: Dict[str, int]

@router.post("/generate")
async def generate_maze(req: GenerateRequest):
    generator = MazeGenerator(req.rows, req.cols)
    grid = generator.generate()
    return {"grid": grid}

@router.post("/solve")
async def solve_maze(req: SolveRequest):
    solver = MazeSolver()
    start_tuple = (req.start["x"], req.start["y"])
    end_tuple = (req.end["x"], req.end["y"])
    
    path = solver.solve(req.grid, start_tuple, end_tuple)
    return {"path": path}
