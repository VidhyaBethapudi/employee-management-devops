import { useEffect, useState } from 'react'
import './App.css'

const emptyForm = {
  name: '',
  email: '',
  department: '',
  designation: '',
  salary: ''
}

async function request(url, options) {
  const response = await fetch(url, options)
  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.message || 'Request failed')
  }

  return data
}

function App() {
  const [employees, setEmployees] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [editing, setEditing] = useState(null)
  const [search, setSearch] = useState('')
  const [message, setMessage] = useState('')
  const [health, setHealth] = useState('Checking')
  const [database, setDatabase] = useState('Checking')

  async function loadEmployees() {
    try {
      setEmployees(await request('/api/employees'))
    } catch {
      setMessage('Employee data is currently unavailable.')
    }
  }

  async function checkHealth() {
    try {
      await request('/api/health')
      setHealth('Online')
    } catch {
      setHealth('Offline')
    }

    try {
      await request('/api/ready')
      setDatabase('Connected')
    } catch {
      setDatabase('Disconnected')
    }
  }

  useEffect(() => {
    checkHealth()
    loadEmployees()
  }, [])

  async function saveEmployee(e) {
    e.preventDefault()

    try {
      await request(
        editing ? `/api/employees/${editing}` : '/api/employees',
        {
          method: editing ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(form)
        }
      )

      setMessage(editing ? 'Employee updated' : 'Employee added')
      setForm(emptyForm)
      setEditing(null)
      await loadEmployees()
    } catch (error) {
      setMessage(error.message)
    }
  }

  function editEmployee(employee) {
    setEditing(employee.id)
    setForm({
      name: employee.name,
      email: employee.email,
      department: employee.department,
      designation: employee.designation,
      salary: employee.salary
    })
  }

  async function deleteEmployee(id) {
    if (!window.confirm('Delete this employee?')) return

    try {
      await request(`/api/employees/${id}`, {
        method: 'DELETE'
      })

      setMessage('Employee deleted')
      await loadEmployees()
    } catch (error) {
      setMessage(error.message)
    }
  }

  const filtered = employees.filter(employee =>
    [employee.name, employee.email, employee.department,
      employee.designation].join(' ')
      .toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="dashboard">
      <header>
        <div>
          <p className="subtitle">WORKFORCE MANAGEMENT</p>
          <h1>Employee Management System</h1>
          <p>Full-stack Cloud & DevOps Platform</p>
        </div>

        <button onClick={() => {
          checkHealth()
          loadEmployees()
        }}>Refresh</button>
      </header>

      <section className="stats">
        <article>
          <p>Total Employees</p>
          <h2>{employees.length}</h2>
        </article>

        <article>
          <p>Departments</p>
          <h2>{new Set(employees.map(e => e.department)).size}</h2>
        </article>

        <article>
          <p>Backend API</p>
          <h2 className={health === 'Online' ? 'green' : 'red'}>
            {health}
          </h2>
        </article>

        <article>
          <p>PostgreSQL</p>
          <h2 className={database === 'Connected' ? 'green' : 'red'}>
            {database}
          </h2>
        </article>
      </section>

      <section className="panel">
        <h2>{editing ? 'Edit Employee' : 'Add Employee'}</h2>

        <form onSubmit={saveEmployee}>
          {Object.keys(emptyForm).map(key => (
            <label key={key}>
              {key.charAt(0).toUpperCase() + key.slice(1)}

              <input
                type={key === 'email' ? 'email' :
                  key === 'salary' ? 'number' : 'text'}
                min={key === 'salary' ? '0' : undefined}
                step={key === 'salary' ? '0.01' : undefined}
                value={form[key]}
                onChange={e => setForm({
                  ...form, [key]: e.target.value
                })}
                required
              />
            </label>
          ))}

          <button type="submit" disabled={database !== 'Connected'}>
            {editing ? 'Update Employee' : 'Add Employee'}
          </button>

          {editing && (
            <button type="button" onClick={() => {
              setEditing(null)
              setForm(emptyForm)
            }}>Cancel</button>
          )}
        </form>

        {message && <p className="message">{message}</p>}
      </section>

      <section className="panel">
        <div className="table-header">
          <h2>Employee Directory</h2>

          <input
            placeholder="Search employees..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Email</th>
                <th>Department</th>
                <th>Designation</th>
                <th>Salary</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filtered.map(employee => (
                <tr key={employee.id}>
                  <td>{employee.id}</td>
                  <td>{employee.name}</td>
                  <td>{employee.email}</td>
                  <td>{employee.department}</td>
                  <td>{employee.designation}</td>
                  <td>{employee.salary}</td>

                  <td className="actions">
                    <button onClick={() => editEmployee(employee)}>
                      Edit
                    </button>

                    <button className="danger"
                      onClick={() => deleteEmployee(employee.id)}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))}

              {!filtered.length && (
                <tr>
                  <td colSpan="7">No employees to display</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <footer>
        React | Node.js | PostgreSQL | Docker |
        Terraform | Kubernetes | AWS
      </footer>
    </div>
  )
}

export default App
