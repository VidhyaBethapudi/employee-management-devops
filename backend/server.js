const express = require('express');
const cors = require('cors');
require('dotenv').config();
const pool = require('./db');

const app = express();

app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;

// Root endpoint
app.get('/', (req, res) => {
    res.json({
        message: 'Employee Management API is running'
    });
});

// Liveness check
app.get('/api/health', (req, res) => {
    res.status(200).json({
        status: 'healthy',
        service: 'employee-backend'
    });
});

// Database readiness check
app.get('/api/ready', async (req, res) => {
    try {
        await pool.query('SELECT 1');
        res.json({ status: 'ready', database: 'connected' });
    } catch (error) {
        res.status(503).json({
            status: 'not ready',
            database: 'disconnected'
        });
    }
});

// Get all employees
app.get('/api/employees', async (req, res) => {
    const result = await pool.query(
        'SELECT * FROM employees ORDER BY id DESC'
    );
    res.json(result.rows);
});

// Get employee by ID
app.get('/api/employees/:id', async (req, res) => {
    const result = await pool.query(
        'SELECT * FROM employees WHERE id = $1',
        [req.params.id]
    );

    if (!result.rows.length) {
        return res.status(404).json({
            message: 'Employee not found'
        });
    }

    res.json(result.rows[0]);
});

// Validate employee data
function validEmployee(data) {
    return ['name', 'email', 'department', 'designation']
        .every(key =>
            typeof data[key] === 'string' &&
            data[key].trim().length > 0
        ) &&
        data.salary !== null &&
        data.salary !== undefined &&
        String(data.salary).trim() !== '' &&
        Number.isFinite(Number(data.salary)) &&
        Number(data.salary) >= 0;
}

// Add employee
app.post('/api/employees', async (req, res) => {
    if (!validEmployee(req.body)) {
        return res.status(400).json({
            message: 'Invalid employee details'
        });
    }

    const { name, email, department, designation, salary } = req.body;

    const result = await pool.query(
        `INSERT INTO employees
        (name, email, department, designation, salary)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING *`,
        [name, email, department, designation, salary]
    );

    res.status(201).json(result.rows[0]);
});

// Update employee
app.put('/api/employees/:id', async (req, res) => {
    if (!validEmployee(req.body)) {
        return res.status(400).json({
            message: 'Invalid employee details'
        });
    }

    const { name, email, department, designation, salary } = req.body;

    const result = await pool.query(
        `UPDATE employees
        SET name=$1, email=$2, department=$3,
            designation=$4, salary=$5
        WHERE id=$6 RETURNING *`,
        [name, email, department, designation,
         salary, req.params.id]
    );

    if (!result.rows.length) {
        return res.status(404).json({
            message: 'Employee not found'
        });
    }

    res.json(result.rows[0]);
});

// Delete employee
app.delete('/api/employees/:id', async (req, res) => {
    const result = await pool.query(
        'DELETE FROM employees WHERE id=$1 RETURNING id',
        [req.params.id]
    );

    if (!result.rows.length) {
        return res.status(404).json({
            message: 'Employee not found'
        });
    }

    res.json({ message: 'Employee deleted successfully' });
});

// Error handling (Express 5)
app.use((err, req, res, next) => {
    console.error(err.message);

    if (err.code === '23505') {
        return res.status(409).json({
            message: 'Employee email already exists'
        });
    }

    if (['22P02', '22001', '22003', '23514'].includes(err.code)) {
        return res.status(400).json({
            message: 'Invalid employee details'
        });
    }

    res.status(500).json({
        message: 'Internal server error'
    });
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
});
