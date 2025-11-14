import heapq
from typing import List, Tuple, Dict, Set

class SnakeAI:
    def __init__(self, rows: int = 20, cols: int = 20):
        self.rows = rows
        self.cols = cols

    def get_next_move(self, snake: List[Dict[str, int]], food: Dict[str, int]) -> str:
        """
        Returns 'UP', 'DOWN', 'LEFT', 'RIGHT'
        snake[0] is head.
        """
        head = snake[0]
        start = (head['x'], head['y'])
        goal = (food['x'], food['y'])
        
        # Create set of obstacles (snake body)
        obstacles = set()
        # Don't include tail as obstacle because it will move
        for segment in snake[:-1]: 
            obstacles.add((segment['x'], segment['y']))
            
        path = self.a_star(start, goal, obstacles)
        
        if not path:
            # Fallback: If no path to food, try to survive by finding path to tail
            # This is a simplified survival strategy
            tail = (snake[-1]['x'], snake[-1]['y'])
            path = self.a_star(start, tail, obstacles)
            
            if not path:
                # If completely trapped, pick any valid neighbor
                neighbors = self.get_neighbors(start, obstacles)
                if neighbors:
                    path = [neighbors[0]]
                else:
                    return "UP" # Game Over inevitable

        # Determine direction from start to first step of path
        next_step = path[0]
        dx = next_step[0] - start[0]
        dy = next_step[1] - start[1]
        
        if dx == 1: return "RIGHT"
        if dx == -1: return "LEFT"
        if dy == 1: return "DOWN"
        if dy == -1: return "UP"
        
        return "RIGHT" # Default

    def a_star(self, start: Tuple[int, int], goal: Tuple[int, int], obstacles: Set[Tuple[int, int]]) -> List[Tuple[int, int]]:
        # Priority Queue: (f_score, x, y)
        open_set = []
        heapq.heappush(open_set, (0, start))
        
        came_from = {}
        
        g_score = {start: 0}
        f_score = {start: self.heuristic(start, goal)}
        
        open_set_hash = {start}
        
        while open_set:
            current = heapq.heappop(open_set)[1]
            open_set_hash.remove(current)
            
            if current == goal:
                return self.reconstruct_path(came_from, current)
            
            for neighbor in self.get_neighbors(current, obstacles):
                tentative_g_score = g_score[current] + 1
                
                if tentative_g_score < g_score.get(neighbor, float('inf')):
                    came_from[neighbor] = current
                    g_score[neighbor] = tentative_g_score
                    f_score[neighbor] = tentative_g_score + self.heuristic(neighbor, goal)
                    
                    if neighbor not in open_set_hash:
                        heapq.heappush(open_set, (f_score[neighbor], neighbor))
                        open_set_hash.add(neighbor)
                        
        return [] # No path found

    def heuristic(self, a: Tuple[int, int], b: Tuple[int, int]) -> int:
        # Manhattan distance
        return abs(a[0] - b[0]) + abs(a[1] - b[1])

    def get_neighbors(self, node: Tuple[int, int], obstacles: Set[Tuple[int, int]]) -> List[Tuple[int, int]]:
        neighbors = []
        x, y = node
        
        # Directions: Right, Left, Down, Up
        for dx, dy in [(1, 0), (-1, 0), (0, 1), (0, -1)]:
            nx, ny = x + dx, y + dy
            
            if 0 <= nx < self.cols and 0 <= ny < self.rows:
                if (nx, ny) not in obstacles:
                    neighbors.append((nx, ny))
                    
        return neighbors

    def reconstruct_path(self, came_from: Dict, current: Tuple[int, int]) -> List[Tuple[int, int]]:
        total_path = [current]
        while current in came_from:
            current = came_from[current]
            total_path.append(current)
        
        # Path is from goal to start, so reverse it
        # We want the path starting from the step AFTER start
        total_path.reverse()
        return total_path[1:] # Exclude start node
