from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from typing import List, Dict
import json

router = APIRouter(prefix="/ws", tags=["multiplayer"])

class ConnectionManager:
    def __init__(self):
        # room_id -> list of WebSockets
        self.active_connections: Dict[str, List[WebSocket]] = {}
        # room_id -> game state (simple)
        self.game_states: Dict[str, dict] = {}

    async def connect(self, websocket: WebSocket, room_id: str):
        await websocket.accept()
        if room_id not in self.active_connections:
            self.active_connections[room_id] = []
            self.game_states[room_id] = {
                "p1_y": 250, 
                "p2_y": 250, 
                "ball": {"x": 400, "y": 300, "dx": 5, "dy": 5},
                "score": {"p1": 0, "p2": 0}
            }
        
        if len(self.active_connections[room_id]) >= 2:
            await websocket.close(code=4000, reason="Room full")
            return False
            
        self.active_connections[room_id].append(websocket)
        return True

    def disconnect(self, websocket: WebSocket, room_id: str):
        if room_id in self.active_connections:
            if websocket in self.active_connections[room_id]:
                self.active_connections[room_id].remove(websocket)
            if not self.active_connections[room_id]:
                del self.active_connections[room_id]
                if room_id in self.game_states:
                    del self.game_states[room_id]

    async def broadcast(self, message: dict, room_id: str):
        if room_id in self.active_connections:
            for connection in self.active_connections[room_id]:
                await connection.send_json(message)

manager = ConnectionManager()

@router.websocket("/pong/{room_id}/{client_id}")
async def websocket_endpoint(websocket: WebSocket, room_id: str, client_id: str):
    connected = await manager.connect(websocket, room_id)
    if not connected:
        return

    try:
        # Notify players
        player_count = len(manager.active_connections[room_id])
        await manager.broadcast({
            "type": "player_join", 
            "count": player_count,
            "msg": f"Player {client_id} joined"
        }, room_id)

        if player_count == 2:
            await manager.broadcast({
                "type": "game_start",
                "msg": "Game Starting!"
            }, room_id)

        while True:
            data = await websocket.receive_json()
            # Expecting: {"type": "move", "y": 123} or {"type": "ball_sync", ...}
            
            # Simple relay for now
            # In a real authoritative server, we would calculate physics here.
            # For this demo, we will relay paddle positions and let P1 be the "host" for ball physics.
            
            await manager.broadcast({
                "type": "update",
                "sender": client_id,
                "data": data
            }, room_id)

    except WebSocketDisconnect:
        manager.disconnect(websocket, room_id)
        await manager.broadcast({"type": "player_leave", "msg": f"Player {client_id} left"}, room_id)
