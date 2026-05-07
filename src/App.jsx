import { useEffect, useMemo, useState } from 'react'
import './App.css'

const STORAGE_KEY = 'wanderer-reminder-todos'

const initialTodos = [
  {
    id: crypto.randomUUID(),
    title: '刷圣遗物并记录词条',
    note: '别让树脂满出来',
    dueAt: new Date(Date.now() + 1000 * 60 * 45).toISOString().slice(0, 16),
    priority: 'high',
    done: false,
    notified: false,
  },
  {
    id: crypto.randomUUID(),
    title: '整理今日学习计划',
    note: '三件最重要的事先写下来',
    dueAt: new Date(Date.now() + 1000 * 60 * 120).toISOString().slice(0, 16),
    priority: 'normal',
    done: false,
    notified: false,
  },
]

const priorityLabels = {
  low: '轻风',
  normal: '巡风',
  high: '疾风',
}

function formatTime(value) {
  if (!value) return '未设定'
  return new Intl.DateTimeFormat('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value))
}

function getStatus(todo) {
  if (todo.done) return 'done'
  if (todo.dueAt && new Date(todo.dueAt).getTime() < Date.now()) return 'overdue'
  return 'active'
}

function App() {
  const [todos, setTodos] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEY)
    return saved ? JSON.parse(saved) : initialTodos
  })
  const [filter, setFilter] = useState('all')
  const [form, setForm] = useState({
    title: '',
    note: '',
    dueAt: '',
    priority: 'normal',
  })
  const [permission, setPermission] = useState(() =>
    'Notification' in window ? Notification.permission : 'unsupported',
  )

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(todos))
  }, [todos])

  useEffect(() => {
    const timer = window.setInterval(() => {
      setTodos((current) =>
        current.map((todo) => {
          const isDue =
            todo.dueAt &&
            !todo.done &&
            !todo.notified &&
            new Date(todo.dueAt).getTime() <= Date.now()

          if (isDue && permission === 'granted') {
            new Notification('风起，任务到点了', {
              body: `${todo.title} · ${priorityLabels[todo.priority]}`,
            })
          }

          return isDue ? { ...todo, notified: true } : todo
        }),
      )
    }, 10000)

    return () => window.clearInterval(timer)
  }, [permission])

  const stats = useMemo(() => {
    const active = todos.filter((todo) => getStatus(todo) === 'active').length
    const overdue = todos.filter((todo) => getStatus(todo) === 'overdue').length
    const done = todos.filter((todo) => todo.done).length
    return { active, overdue, done, total: todos.length }
  }, [todos])

  const filteredTodos = useMemo(() => {
    return todos
      .filter((todo) => filter === 'all' || getStatus(todo) === filter)
      .sort((a, b) => {
        if (a.done !== b.done) return a.done ? 1 : -1
        if (!a.dueAt) return 1
        if (!b.dueAt) return -1
        return new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime()
      })
  }, [filter, todos])

  function addTodo(event) {
    event.preventDefault()
    const title = form.title.trim()
    if (!title) return

    setTodos((current) => [
      {
        id: crypto.randomUUID(),
        title,
        note: form.note.trim(),
        dueAt: form.dueAt,
        priority: form.priority,
        done: false,
        notified: false,
      },
      ...current,
    ])

    setForm({ title: '', note: '', dueAt: '', priority: 'normal' })
  }

  async function requestNotifications() {
    if (!('Notification' in window)) return
    const result = await Notification.requestPermission()
    setPermission(result)
  }

  function toggleDone(id) {
    setTodos((current) =>
      current.map((todo) =>
        todo.id === id ? { ...todo, done: !todo.done, notified: false } : todo,
      ),
    )
  }

  function removeTodo(id) {
    setTodos((current) => current.filter((todo) => todo.id !== id))
  }

  return (
    <main className="app-shell">
      <section className="hero-panel" aria-label="流浪者主题待办提醒">
        <div className="hero-copy">
          <p className="eyebrow">Anemo Reminder Desk</p>
          <h1>流浪者的风纪待办</h1>
          <p className="hero-text">
            把任务交给风铃守时：设定截止时间、标记优先级，到点用浏览器提醒你。
          </p>
        </div>

        <div className="wanderer-visual" aria-hidden="true">
          <div className="hat-rim"></div>
          <div className="hat-crown"></div>
          <div className="veil veil-left"></div>
          <div className="veil veil-right"></div>
          <div className="vision-core"></div>
          <span className="wind-line line-a"></span>
          <span className="wind-line line-b"></span>
          <span className="wind-line line-c"></span>
        </div>
      </section>

      <section className="workspace">
        <aside className="control-panel">
          <form className="todo-form" onSubmit={addTodo}>
            <label>
              <span>任务</span>
              <input
                value={form.title}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    title: event.target.value,
                  }))
                }
                placeholder="写下要完成的事"
              />
            </label>

            <label>
              <span>备注</span>
              <textarea
                value={form.note}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    note: event.target.value,
                  }))
                }
                placeholder="补充地点、材料或小提醒"
              />
            </label>

            <label>
              <span>提醒时间</span>
              <input
                type="datetime-local"
                value={form.dueAt}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    dueAt: event.target.value,
                  }))
                }
              />
            </label>

            <div className="priority-row" role="radiogroup" aria-label="优先级">
              {Object.entries(priorityLabels).map(([value, label]) => (
                <button
                  className={form.priority === value ? 'selected' : ''}
                  key={value}
                  onClick={() =>
                    setForm((current) => ({ ...current, priority: value }))
                  }
                  type="button"
                >
                  {label}
                </button>
              ))}
            </div>

            <button className="primary-action" type="submit">
              加入清单
            </button>
          </form>

          <button
            className="notify-action"
            disabled={permission === 'granted' || permission === 'unsupported'}
            onClick={requestNotifications}
            type="button"
          >
            {permission === 'granted'
              ? '提醒已开启'
              : permission === 'unsupported'
                ? '浏览器不支持提醒'
                : '开启到点提醒'}
          </button>
        </aside>

        <section className="task-panel">
          <div className="panel-top">
            <div>
              <p className="eyebrow">Today Flow</p>
              <h2>今日风向</h2>
            </div>
            <div className="stats" aria-label="任务统计">
              <span>{stats.active} 进行中</span>
              <span>{stats.overdue} 已逾期</span>
              <span>{stats.done} 已完成</span>
            </div>
          </div>

          <div className="filter-tabs" role="tablist" aria-label="筛选任务">
            {[
              ['all', `全部 ${stats.total}`],
              ['active', `进行中 ${stats.active}`],
              ['overdue', `逾期 ${stats.overdue}`],
              ['done', `完成 ${stats.done}`],
            ].map(([value, label]) => (
              <button
                aria-selected={filter === value}
                className={filter === value ? 'active' : ''}
                key={value}
                onClick={() => setFilter(value)}
                role="tab"
                type="button"
              >
                {label}
              </button>
            ))}
          </div>

          <div className="task-list">
            {filteredTodos.length === 0 ? (
              <div className="empty-state">这阵风里暂时没有任务。</div>
            ) : (
              filteredTodos.map((todo) => {
                const status = getStatus(todo)
                return (
                  <article
                    className={`task-card ${status} priority-${todo.priority}`}
                    key={todo.id}
                  >
                    <button
                      aria-label={todo.done ? '标记为未完成' : '标记为完成'}
                      className="check-button"
                      onClick={() => toggleDone(todo.id)}
                      type="button"
                    >
                      {todo.done ? '✓' : ''}
                    </button>
                    <div className="task-content">
                      <div className="task-heading">
                        <h3>{todo.title}</h3>
                        <span>{priorityLabels[todo.priority]}</span>
                      </div>
                      {todo.note && <p>{todo.note}</p>}
                      <div className="task-meta">
                        <span>{formatTime(todo.dueAt)}</span>
                        {status === 'overdue' && <strong>已到点</strong>}
                        {status === 'done' && <strong>完成</strong>}
                      </div>
                    </div>
                    <button
                      aria-label="删除任务"
                      className="delete-button"
                      onClick={() => removeTodo(todo.id)}
                      type="button"
                    >
                      ×
                    </button>
                  </article>
                )
              })
            )}
          </div>
        </section>
      </section>
    </main>
  )
}

export default App
