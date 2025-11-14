import random
from typing import List, Tuple, Dict

class MazeGenerator:
    def __init__(self, rows: int, cols: int):
        self.rows = rows
        self.cols = cols
        self.grid = [[0 for _ in range(cols)] for _ in range(rows)]

    def generate(self) -> List[List[int]]:
        # Reset grid
        self.grid = [[0 for _ in range(self.cols)] for _ in range(self.rows)]
        
        # Start at (1, 1)
        stack = [(1, 1)]
        self.grid[1][1] = 1
        
        dirs = [(0, 2), (2, 0), (0, -2), (-2, 0)]
        
        while stack:
            current_x, current_y = stack[-1]
            neighbors = []
            
            for dx, dy in dirs:
                nx, ny = current_x + dx, current_y + dy
                
                if 0 < nx < self.cols - 1 and 0 < ny < self.rows - 1 and self.grid[ny][nx] == 0:
                    neighbors.append((nx, ny, dx // 2, dy // 2))
            
            if neighbors:
                nx, ny, mid_x, mid_y = random.choice(neighbors)
                self.grid[ny][nx] = 1
                self.grid[current_y + mid_y][current_x + mid_x] = 1
                stack.append((nx, ny))
            else:
                stack.pop()
                
        # Set Start and End
        self.grid[1][1] = 2
        self.grid[self.rows - 2][self.cols - 2] = 3
        
        return self.grid

class MazeSolver:
    def solve(self, grid: List[List[int]], start: Tuple[int, int], end: Tuple[int, int]) -> List[Dict[str, int]]:
        rows = len(grid)
        cols = len(grid[0])
        
        queue = [[start]]
        visited = set()
        visited.add(start)
        
        dirs = [(0, 1), (1, 0), (0, -1), (-1, 0)]
        
        while queue:
            path = queue.pop(0)
            cx, cy = path[-1]
            
            if (cx, cy) == end:
                return [{"x": x, "y": y} for x, y in path]
            
            for dx, dy in dirs:
                nx, ny = cx + dx, cy + dy
                
                if 0 <= nx < cols and 0 <= ny < rows and grid[ny][nx] != 0 and (nx, ny) not in visited:
                    visited.add((nx, ny))
                    new_path = list(path)
                    new_path.append((nx, ny))
                    queue.append(new_path)
                    
        return [] # No solution
