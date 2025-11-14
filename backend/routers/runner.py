from fastapi import APIRouter
from pydantic import BaseModel
from typing import List
import random

router = APIRouter(prefix="/runner", tags=["runner"])

class SegmentRequest(BaseModel):
    level: int
    speed: float

class Obstacle(BaseModel):
    type: str # 'cactus' | 'bird'
    x_offset: int # Relative to start of segment

class SegmentResponse(BaseModel):
    obstacles: List[Obstacle]
    segment_length: int

@router.post("/segment", response_model=SegmentResponse)
async def generate_segment(req: SegmentRequest):
    obstacles = []
    # Segment length increases with speed to reduce fetch frequency
    segment_length = 2000 + int(req.speed * 100)
    
    # Minimum distance between obstacles to ensure jumpability
    # Reduced spacing for more action
    min_spacing = 200 + (req.speed * 5)
    
    current_x = 500 # Start a bit into the segment
    
    while current_x < segment_length - 200:
        # Chance to spawn obstacle based on level
        # Increased base chance from 0.3 to 0.6 for more obstacles immediately
        spawn_chance = min(0.6 + (req.level * 0.05), 0.9)
        
        if random.random() < spawn_chance:
            obs_type = 'bird' if req.level > 2 and random.random() > 0.7 else 'cactus'
            
            obstacles.append(Obstacle(type=obs_type, x_offset=current_x))
            
            # Add spacing
            current_x += min_spacing + random.randint(0, 150)
        else:
            # Empty space
            current_x += 100
            
    return SegmentResponse(obstacles=obstacles, segment_length=segment_length)
