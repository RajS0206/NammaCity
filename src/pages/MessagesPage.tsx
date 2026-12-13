import {
  ExternalLink,
  MessageSquare,
  Search,
  Send,
  SquarePen,
  X,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AuthGateCard } from '../components/AuthGateCard'
import { RoleBadge } from '../components/DemoBadge'
import { useCivic } from '../context/CivicContext'
import type { MessageThread, ThreadParticipant } from '../types/civic'

function getCounterpart(
  thread: MessageThread,
  currentUserId: string,
): ThreadParticipant {
  const other = thread.participants?.find((p) => p.id !== currentUserId)
  if (other) return other
  return {
    id: 'other',
    name: thread.ngoName || thread.citizenName,
    role: 'ngo',
    avatarInitials: (thread.ngoName || thread.citizenName || 'NC')
      .split(/\s+/)
      .map((w) => w[0]?.toUpperCase() ?? '')
      .join('')
      .slice(0, 2),
    accentBg: 'bg-teal-900 text-white',
  }
}

export function MessagesPage() {
  const {
    state,
    currentUser,
    myMessageThreads,
    sendDirectMessage,
    markThreadRead,
    openOrCreateDirectThread,
  } = useCivic()
  const [searchParams, setSearchParams] = useSearchParams()
  const requestedThreadId = searchParams.get('thread')

  const [selectedThreadId, setSelectedThreadId] = useState<string>(
    requestedThreadId || myMessageThreads[0]?.id || '',
  )
  const [searchQuery, setSearchQuery] = useState('')
  const [draftText, setDraftText] = useState('')
  const [showNewMessage, setShowNewMessage] = useState(false)
  const [recipientSearch, setRecipientSearch] = useState('')
  const [selectedProposalId, setSelectedProposalId] = useState('')

  useEffect(() => {
    if (
      requestedThreadId &&
      myMessageThreads.some((t) => t.id === requestedThreadId)
    ) {
      setSelectedThreadId(requestedThreadId)
    }
  }, [requestedThreadId, myMessageThreads])

  const filteredThreads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return myMessageThreads
    return myMessageThreads.filter((t) => {
      const counterpart = getCounterpart(t, currentUser.id)
      return `${counterpart.name} ${counterpart.organization ?? ''} ${t.title} ${t.ward}`
        .toLowerCase()
        .includes(q)
    })
  }, [myMessageThreads, searchQuery, currentUser.id])

  const activeThread =
    myMessageThreads.find((t) => t.id === selectedThreadId) ??
    filteredThreads[0] ??
    myMessageThreads[0]

  useEffect(() => {
    if (activeThread) {
      markThreadRead(activeThread.id)
    }
  }, [activeThread, currentUser.id, markThreadRead])

  const availableRecipients = useMemo(() => {
    const q = recipientSearch.trim().toLowerCase()
    return state.accounts.filter((acc) => {
      if (acc.id === currentUser.id) return false
      if (!q) return true
      return `${acc.name} ${acc.organization} ${acc.ward} ${acc.role}`
        .toLowerCase()
        .includes(q)
    })
  }, [state.accounts, currentUser.id, recipientSearch])

  const handleSelectThread = (id: string) => {
    setSelectedThreadId(id)
    setSearchParams({ thread: id })
    markThreadRead(id)
  }

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeThread || !draftText.trim()) return
    sendDirectMessage(activeThread.id, draftText)
    setDraftText('')
  }

  const handleStartDirectChat = (targetUserId: string) => {
    const id = openOrCreateDirectThread(
      targetUserId,
      selectedProposalId || undefined,
    )
    setShowNewMessage(false)
    setRecipientSearch('')
    setSelectedProposalId('')
    if (id) handleSelectThread(id)
  }

  if (!state.isAuthenticated) {
    return (
      <AuthGateCard
        title="Sign in to view Messages"
        description="Sign in or create a Citizen or Partner NGO account to send and receive private direct messages."
      />
    )
  }

  const activeCounterpart = activeThread
    ? getCounterpart(activeThread, currentUser.id)
    : null

  return (
    <div className="mx-auto max-w-6xl space-y-5 px-4 py-7 sm:px-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-serif text-3xl font-bold text-slate-950">
              Messages
            </h1>
            <RoleBadge role={currentUser.role} label={currentUser.name} />
          </div>
          <p className="mt-1 text-xs text-slate-600">
            Private direct chats between you and specific Citizens or Partner NGOs.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowNewMessage((v) => !v)}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-900 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-800"
        >
          <SquarePen className="h-4 w-4" />
          New Message
        </button>
      </div>

      {/* Instagram-style New Message Recipient Picker */}
      {showNewMessage && (
        <div className="rounded-3xl border border-emerald-200 bg-white p-5 shadow-md">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-sm font-bold text-slate-950">
              New Message — Choose a User or NGO
            </h2>
            <button
              type="button"
              onClick={() => setShowNewMessage(false)}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div className="relative">
              <Search className="absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={recipientSearch}
                onChange={(e) => setRecipientSearch(e.target.value)}
                placeholder="Search Citizen or NGO by name, org, ward..."
                className="w-full rounded-xl border border-slate-200 py-2 pr-3 pl-8 text-xs outline-none focus:border-emerald-700"
              />
            </div>
            <select
              value={selectedProposalId}
              onChange={(e) => setSelectedProposalId(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-emerald-700"
            >
              <option value="">Direct Message (No proposal attached)</option>
              {state.proposals.map((p) => (
                <option key={p.id} value={p.id}>
                  About: {p.title}
                </option>
              ))}
            </select>
          </div>

          <div className="mt-3 grid max-h-60 gap-2 overflow-y-auto sm:grid-cols-2">
            {availableRecipients.length === 0 ? (
              <p className="col-span-2 py-4 text-center text-xs text-slate-500">
                No matching accounts found.
              </p>
            ) : (
              availableRecipients.map((acc) => (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => handleStartDirectChat(acc.id)}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-3 text-left transition hover:border-emerald-700 hover:bg-emerald-50/60"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${acc.accentBg}`}
                    >
                      {acc.avatarInitials}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-xs font-bold text-slate-950">
                          {acc.name}
                        </span>
                        <RoleBadge role={acc.role} />
                      </div>
                      <p className="truncate text-[11px] text-slate-500">
                        {acc.role === 'ngo' ? acc.organization : acc.ward}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-lg bg-emerald-900 px-2.5 py-1 text-[10px] font-bold text-white">
                    Message
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      )}

      {/* Split Instagram DM Inbox */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left: Your Conversations */}
        <aside className="space-y-3 lg:col-span-4">
          <div className="relative">
            <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search your chats..."
              className="w-full rounded-2xl border border-slate-200 bg-white py-2.5 pr-3 pl-9 text-xs outline-none focus:border-emerald-700"
            />
          </div>

          <div className="space-y-2">
            {filteredThreads.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center text-xs text-slate-500">
                No direct messages yet. Click <strong>New Message</strong> to chat with a Citizen or NGO.
              </div>
            ) : (
              filteredThreads.map((t) => {
                const isActive = activeThread?.id === t.id
                const unread = t.unreadByUser
                  ? (t.unreadByUser[currentUser.id] ?? 0)
                  : (t.unreadByRole[state.currentRole] ?? 0)
                const lastMsg = t.messages[t.messages.length - 1]
                const counterpart = getCounterpart(t, currentUser.id)

                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => handleSelectThread(t.id)}
                    className={`flex w-full items-center gap-3 rounded-2xl border p-3.5 text-left transition ${
                      isActive
                        ? 'border-emerald-800 bg-emerald-950 text-white shadow-md'
                        : 'border-slate-200 bg-white text-slate-900 hover:border-emerald-700/40'
                    }`}
                  >
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold ${counterpart.accentBg}`}
                    >
                      {counterpart.avatarInitials}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-bold">
                          {counterpart.name}
                        </span>
                        {unread > 0 && (
                          <span className="shrink-0 rounded-full bg-amber-400 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-950">
                            {unread}
                          </span>
                        )}
                      </div>
                      <p
                        className={`truncate text-[11px] font-medium ${
                          isActive ? 'text-amber-300' : 'text-emerald-800'
                        }`}
                      >
                        {counterpart.role === 'ngo'
                          ? counterpart.organization || 'Partner NGO'
                          : 'Citizen'}
                        {t.proposalId ? ` · ${t.title}` : ''}
                      </p>
                      <p
                        className={`mt-0.5 truncate text-xs ${
                          isActive ? 'text-emerald-100/80' : 'text-slate-500'
                        }`}
                      >
                        {lastMsg ? lastMsg.text : 'Say hello...'}
                      </p>
                    </div>
                  </button>
                )
              })
            )}
          </div>
        </aside>

        {/* Right: Active Chat Panel */}
        <section className="lg:col-span-8">
          {activeThread && activeCounterpart ? (
            <div className="flex h-[560px] flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
              {/* Thread Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-3.5">
                <div className="flex min-w-0 items-center gap-3">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold ${activeCounterpart.accentBg}`}
                  >
                    {activeCounterpart.avatarInitials}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h2 className="truncate text-sm font-bold text-slate-950">
                        {activeCounterpart.name}
                      </h2>
                      <RoleBadge role={activeCounterpart.role} />
                    </div>
                    <p className="truncate text-[11px] text-slate-500">
                      {activeCounterpart.organization || activeThread.ward}
                    </p>
                  </div>
                </div>

                {activeThread.proposalId && (
                  <Link
                    to={`/proposals/${activeThread.proposalId}`}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 hover:bg-slate-50"
                  >
                    View Proposal
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                )}
              </div>

              {/* Message List */}
              <div className="flex-1 space-y-3.5 overflow-y-auto bg-[#F8FAF7] p-5">
                {activeThread.messages.length === 0 ? (
                  <div className="flex h-full flex-col items-center justify-center text-center text-slate-500">
                    <MessageSquare className="h-8 w-8 text-slate-300" />
                    <p className="mt-2 text-sm font-semibold text-slate-700">
                      Start chatting with {activeCounterpart.name}
                    </p>
                    <p className="mt-1 max-w-sm text-xs">
                      Only you and {activeCounterpart.name} see this conversation.
                    </p>
                  </div>
                ) : (
                  activeThread.messages.map((msg) => {
                    const isMine = msg.senderId
                      ? msg.senderId === currentUser.id
                      : msg.senderRole === state.currentRole
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                      >
                        <div className="mb-1 flex items-center gap-2 text-[11px]">
                          <span className="font-bold text-slate-700">
                            {msg.senderName}
                          </span>
                          <span className="font-mono text-[10px] text-slate-400">
                            {new Date(msg.createdAt).toLocaleTimeString('en-IN', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                        <div
                          className={`max-w-lg rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-xs ${
                            isMine
                              ? 'rounded-tr-sm bg-emerald-900 text-white'
                              : 'rounded-tl-sm border border-slate-200 bg-white text-slate-800'
                          }`}
                        >
                          {msg.text}
                        </div>
                      </div>
                    )
                  })
                )}
              </div>

              {/* Message Composer */}
              <form
                onSubmit={handleSend}
                className="flex items-center gap-2.5 border-t border-slate-200 bg-white p-4"
              >
                <input
                  type="text"
                  value={draftText}
                  onChange={(e) => setDraftText(e.target.value)}
                  placeholder={`Message ${activeCounterpart.name}...`}
                  className="flex-1 rounded-full border border-slate-300 bg-slate-50 px-4 py-2.5 text-xs outline-none focus:border-emerald-800 focus:bg-white"
                />
                <button
                  type="submit"
                  disabled={!draftText.trim()}
                  className="inline-flex items-center gap-1.5 rounded-full bg-emerald-900 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                  Send
                </button>
              </form>
            </div>
          ) : (
            <div className="flex h-[420px] flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
              <MessageSquare className="h-10 w-10 text-slate-300" />
              <p className="mt-3 text-sm font-bold text-slate-700">
                Your Messages
              </p>
              <p className="mt-1 max-w-xs text-xs text-slate-500">
                Select a conversation on the left or click New Message to send a private message to any user or NGO.
              </p>
              <button
                type="button"
                onClick={() => setShowNewMessage(true)}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-900 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800"
              >
                <SquarePen className="h-3.5 w-3.5" />
                Send Message
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
