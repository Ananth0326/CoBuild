from typing import Dict, List
from fastapi import WebSocket

class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[str, Dict[str, WebSocket]] = {}
        self.global_connections: Dict[str, List[WebSocket]] = {}

    async def connect(self, project_id: str, websocket: WebSocket, username: str):
        await websocket.accept()
        room = self.active_connections.setdefault(project_id, {})
        room[username] = websocket

    def disconnect(self, project_id: str, username: str):
        room = self.active_connections.get(project_id)
        if room and username in room:
            del room[username]
            if not room:
                del self.active_connections[project_id]

    async def connect_global(self, user_id: str, websocket: WebSocket):
        await websocket.accept()
        self.global_connections.setdefault(user_id, []).append(websocket)

    def disconnect_global(self, user_id: str, websocket: WebSocket):
        if user_id in self.global_connections:
            if websocket in self.global_connections[user_id]:
                self.global_connections[user_id].remove(websocket)
            if not self.global_connections[user_id]:
                del self.global_connections[user_id]

    async def send_to_user(self, user_id: str, message: dict):
        for ws in list(self.global_connections.get(str(user_id), [])):
            try:
                await ws.send_json(message)
            except Exception:
                pass

    async def send_personal_message(self, message: dict, websocket: WebSocket):
        await websocket.send_json(message)

    async def broadcast(self, project_id: str, message: dict):
        for websocket in list(self.active_connections.get(project_id, {}).values()):
            try:
                await websocket.send_json(message)
            except Exception:
                pass

    async def disconnect_all(self):
        for rooms in list(self.active_connections.values()):
            for websocket in list(rooms.values()):
                await websocket.close()
        for websockets in list(self.global_connections.values()):
            for websocket in websockets:
                await websocket.close()
        self.active_connections.clear()
        self.global_connections.clear()

manager = ConnectionManager()
