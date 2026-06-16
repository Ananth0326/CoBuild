import { useEffect, useMemo, useRef, useState } from 'react'
import { getProjectMessages } from '../api/api'
import type { ChatMessage } from '../types'

interface Props {
  projectId: string
}

export default function ChatRoom({ projectId }: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [text, setText] = useState('')
  const wsRef = useRef<WebSocket | null>(null)

  useEffect(() => {
    getProjectMessages(projectId).then((resp) => setMessages(resp.data)).catch(() => {})
    const token = localStorage.getItem('cobuild_token')
    if (!token) return
    const socket = new WebSocket(`ws://localhost:8000/api/v1/chat/ws/${projectId}?token=${token}`)
    wsRef.current = socket
    socket.onmessage = (event) => {
      const data = JSON.parse(event.data)
      if (data.type === 'message') {
        setMessages((current) => [...current, data])
      }
    }
    return () => {
      socket.close()
    }
  }, [projectId])

  const sortedMessages = useMemo(() => messages.slice().sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()), [messages])

  const handleSend = () => {
    if (!text.trim()) return
    wsRef.current?.send(JSON.stringify({ type: 'message', content: text }))
    setText('')
  }

  return (
    <div className='rounded-3xl border border-slate-800 bg-slate-900 p-6'>
      <h2 className='text-xl font-semibold text-white'>Team Chat</h2>
      <div className='mt-4 max-h-[360px] space-y-3 overflow-y-auto pr-2'>
        {sortedMessages.map((message) => (
          <div key={message.id} className='rounded-3xl bg-slate-800 p-4'>
            <div className='flex items-center justify-between gap-3'>
              <span className='font-semibold text-white'>{message.author_name}</span>
              <span className='text-xs text-slate-500'>{new Date(message.created_at).toLocaleTimeString()}</span>
            </div>
            <p className='mt-2 text-slate-300'>{message.content}</p>
          </div>
        ))}
      </div>
      <div className='mt-4 flex gap-3'>
        <input
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder='Send a quick update...'
          className='flex-1 rounded-3xl border border-slate-800 bg-slate-950 px-4 py-3 text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500'
        />
        <button onClick={handleSend} className='rounded-3xl bg-sky-600 px-5 py-3 font-semibold text-white hover:bg-sky-500'>Send</button>
      </div>
    </div>
  )
}
