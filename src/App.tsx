import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import './App.css'

type Todo = {
  id: string
  text: string
  completed: boolean
}

type Filter = 'all' | 'active' | 'completed'
type StoredTodo = {
  id: string
  text: string
  completed: boolean
}

const STORAGE_KEY = 'react-todo-opencode.todos'

const filterOptions: ReadonlyArray<{ value: Filter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'completed', label: 'Completed' },
]

function loadTodos(): Todo[] {
  if (typeof window === 'undefined') {
    return []
  }

  try {
    const storedTodos = window.localStorage.getItem(STORAGE_KEY)
    if (!storedTodos) {
      return []
    }

    const parsedTodos = JSON.parse(storedTodos) as unknown
    if (!Array.isArray(parsedTodos)) {
      return []
    }

    return parsedTodos.reduce<Todo[]>((acc, todo) => {
      if (!isStoredTodo(todo)) {
        return acc
      }

      const text = todo.text.trim()
      if (!text) {
        return acc
      }

      acc.push({ id: todo.id, text, completed: todo.completed })
      return acc
    }, [])
  } catch {
    return []
  }
}

function isStoredTodo(value: unknown): value is StoredTodo {
  if (typeof value !== 'object' || value === null) {
    return false
  }

  const item = value as Record<string, unknown>
  return (
    typeof item.id === 'string' &&
    typeof item.text === 'string' &&
    typeof item.completed === 'boolean'
  )
}

function createTodoId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID()
  }

  return String(Date.now())
}

function App() {
  const [todos, setTodos] = useState<Todo[]>(loadTodos)
  const [filter, setFilter] = useState<Filter>('all')
  const [newTodoText, setNewTodoText] = useState('')

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(todos))
    } catch {
      // Ignore storage failures and keep the app usable.
    }
  }, [todos])

  const visibleTodos = todos.filter((todo) => {
    if (filter === 'active') {
      return !todo.completed
    }

    if (filter === 'completed') {
      return todo.completed
    }

    return true
  })

  const activeCount = todos.filter((todo) => !todo.completed).length
  const completedCount = todos.length - activeCount

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const nextText = newTodoText.trim()
    if (!nextText) {
      return
    }

    setTodos((currentTodos) => [
      ...currentTodos,
      { id: createTodoId(), text: nextText, completed: false },
    ])
    setNewTodoText('')
  }

  function toggleTodo(id: string) {
    setTodos((currentTodos) =>
      currentTodos.map((todo) =>
        todo.id === id ? { ...todo, completed: !todo.completed } : todo,
      ),
    )
  }

  function deleteTodo(id: string) {
    setTodos((currentTodos) => currentTodos.filter((todo) => todo.id !== id))
  }

  function clearCompleted() {
    setTodos((currentTodos) => currentTodos.filter((todo) => !todo.completed))
  }

  return (
    <main className="app-shell">
      <section className="todo-app" aria-label="Todo app">
        <header className="todo-header">
          <div>
            <p className="eyebrow">Todo app</p>
            <h1>Tasks</h1>
          </div>
          <p className="todo-meta">
            {activeCount} {activeCount === 1 ? 'item' : 'items'} left
          </p>
        </header>

        <TodoForm value={newTodoText} onChange={setNewTodoText} onSubmit={handleSubmit} />

        <TodoFilters currentFilter={filter} onFilterChange={setFilter} />

        {completedCount > 0 ? (
          <div className="todo-actions">
            <button className="clear-button" type="button" onClick={clearCompleted}>
              Clear completed
            </button>
          </div>
        ) : null}

        <TodoList
          todos={visibleTodos}
          emptyMessage={
            todos.length === 0
              ? 'No todos yet. Add your first task.'
              : 'No todos match this filter.'
          }
          onToggle={toggleTodo}
          onDelete={deleteTodo}
        />
      </section>
    </main>
  )
}

type TodoFormProps = {
  value: string
  onChange: (value: string) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
}

function TodoForm({ value, onChange, onSubmit }: TodoFormProps) {
  return (
    <form className="todo-form" onSubmit={onSubmit}>
      <label className="sr-only" htmlFor="todo-text">
        New todo
      </label>
      <input
        id="todo-text"
        className="todo-input"
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Add a todo"
      />
      <button className="todo-button" type="submit">
        Add
      </button>
    </form>
  )
}

type TodoFiltersProps = {
  currentFilter: Filter
  onFilterChange: (filter: Filter) => void
}

function TodoFilters({ currentFilter, onFilterChange }: TodoFiltersProps) {
  return (
    <fieldset className="todo-filters">
      <legend className="filter-legend">Filter todos</legend>
      <div className="filter-group">
        {filterOptions.map((option) => (
          <button
            key={option.value}
            type="button"
            className={option.value === currentFilter ? 'filter is-active' : 'filter'}
            onClick={() => onFilterChange(option.value)}
            aria-pressed={option.value === currentFilter}
          >
            {option.label}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

type TodoListProps = {
  todos: Todo[]
  emptyMessage: string
  onToggle: (id: string) => void
  onDelete: (id: string) => void
}

function TodoList({ todos, emptyMessage, onToggle, onDelete }: TodoListProps) {
  if (todos.length === 0) {
    return <p className="empty-state">{emptyMessage}</p>
  }

  return (
    <ul className="todo-list">
      {todos.map((todo) => (
        <li key={todo.id} className="todo-item">
          <label className="todo-label">
            <input
              type="checkbox"
              checked={todo.completed}
              onChange={() => onToggle(todo.id)}
            />
            <span className={todo.completed ? 'todo-text is-completed' : 'todo-text'}>
              {todo.text}
            </span>
          </label>

          <button
            className="delete-button"
            type="button"
            onClick={() => onDelete(todo.id)}
            aria-label={`Delete todo: ${todo.text}`}
          >
            Delete
          </button>
        </li>
      ))}
    </ul>
  )
}

export default App
