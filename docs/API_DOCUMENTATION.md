# Leave Management System - API Documentation

## Base URL
```
http://localhost:5000/api
```

## Authentication
All endpoints (except `/auth/login`) require a JWT token in the Authorization header:
```
Authorization: Bearer <token>
```

## Authentication Endpoints

### Login
```
POST /auth/login
Content-Type: application/json

{
  "username": "admin",
  "password": "admin123"
}

Response:
{
  "token": "eyJ0eXAiOiJKV1QiLCJhbGc...",
  "user": {
    "id": "uuid",
    "username": "admin",
    "email": "admin@company.com",
    "role": "admin"
  }
}
```

### Verify Token
```
GET /auth/verify

Response:
{
  "valid": true,
  "user": { ... }
}
```

### Change Password
```
POST /auth/change-password
Content-Type: application/json

{
  "current_password": "admin123",
  "new_password": "newpassword123"
}
```

## Employee Endpoints

### Get All Employees
```
GET /employees?department=Engineering&status=active&search=Rajesh

Response:
[
  {
    "id": "uuid",
    "employee_code": "EMP001",
    "name": "Rajesh Kumar",
    "email": "rajesh@company.com",
    "gender": "Male",
    "date_of_joining": "2020-01-15",
    "rank": "Manager",
    "department": "Engineering"
  }
]
```

### Get Single Employee
```
GET /employees/:id

Response:
{
  "id": "uuid",
  "employee_code": "EMP001",
  "name": "Rajesh Kumar",
  "leave_balances": [
    {
      "id": "uuid",
      "leave_type_id": "uuid",
      "code": "EL",
      "name": "Earned Leave",
      "opening_balance": 0,
      "entitled_days": 60,
      "taken_days": 5,
      "available_days": 55
    }
  ]
}
```

### Create Employee
```
POST /employees
Content-Type: application/json

{
  "employee_code": "EMP011",
  "name": "New Employee",
  "email": "new@company.com",
  "phone": "98765-43220",
  "gender": "Female",
  "date_of_joining": "2026-02-01",
  "rank": "Engineer",
  "department": "Engineering"
}

Response:
{
  "id": "uuid",
  "employee_code": "EMP011",
  "name": "New Employee",
  "message": "Employee created successfully"
}
```

### Update Employee
```
PUT /employees/:id
Content-Type: application/json

{
  "name": "Updated Name",
  "rank": "Senior Engineer",
  "department": "Engineering"
}

Response:
{
  "message": "Employee updated successfully"
}
```

### Delete Employee (Soft Delete)
```
DELETE /employees/:id

Response:
{
  "message": "Employee deleted successfully"
}
```

## Leave Endpoints

### Get Leave Balance
```
GET /leave/balance/:employeeId

Response:
[
  {
    "id": "uuid",
    "employee_id": "uuid",
    "leave_type_id": "uuid",
    "code": "EL",
    "name": "Earned Leave",
    "opening_balance": 0,
    "entitled_days": 60,
    "taken_days": 5,
    "available_days": 55,
    "year": 2026
  }
]
```

### Get Leave Applications
```
GET /leave/applications?employee_id=uuid&status=pending&from_date=2026-02-01&to_date=2026-02-28

Response:
[
  {
    "id": "uuid",
    "employee_id": "uuid",
    "employee_name": "Rajesh Kumar",
    "leave_type_id": "uuid",
    "leave_type_code": "EL",
    "from_date": "2026-02-05",
    "to_date": "2026-02-06",
    "reason": "Personal work",
    "status": "approved",
    "working_days_count": 2,
    "approver_id": "uuid",
    "approval_date": "2026-02-05T10:30:00",
    "created_at": "2026-02-01T09:00:00"
  }
]
```

### Apply Leave
```
POST /leave/apply
Content-Type: application/json

{
  "employee_id": "uuid",
  "leave_type_id": "uuid",
  "from_date": "2026-03-01",
  "to_date": "2026-03-05",
  "reason": "Annual vacation"
}

Response:
{
  "id": "uuid",
  "message": "Leave application submitted"
}
```

### Approve/Reject Leave
```
PUT /leave/applications/:id
Content-Type: application/json

{
  "status": "approved",
  "reason": "Approved"
}

Response:
{
  "message": "Application approved"
}
```

### Cancel Leave
```
DELETE /leave/applications/:id

Response:
{
  "message": "Application cancelled"
}
```

## Holiday Endpoints

### Get Holidays
```
GET /holidays?year=2026

Response:
[
  {
    "id": "uuid",
    "holiday_date": "2026-01-26",
    "holiday_name": "Republic Day",
    "holiday_type": "GH",
    "year": 2026
  }
]
```

### Create Holiday
```
POST /holidays
Content-Type: application/json

{
  "holiday_date": "2026-01-15",
  "holiday_name": "Makar Sankranti",
  "holiday_type": "RH",
  "year": 2026
}

Response:
{
  "id": "uuid",
  "holiday_date": "2026-01-15",
  "holiday_name": "Makar Sankranti"
}
```

## Dashboard Endpoints

### Get Statistics
```
GET /dashboard/stats

Response:
{
  "total_employees": 10,
  "pending_approvals": 3,
  "on_leave_today": 2,
  "leave_breakdown": [
    {
      "code": "EL",
      "name": "Earned Leave",
      "count": 5
    }
  ]
}
```

### Get Employees On Leave Today
```
GET /dashboard/on-leave-today

Response:
[
  {
    "id": "uuid",
    "employee_code": "EMP001",
    "name": "Rajesh Kumar",
    "leave_type": "EL"
  }
]
```

### Get Charts Data
```
GET /dashboard/charts-data

Response:
{
  "leave_usage": [
    {
      "code": "EL",
      "name": "Earned Leave",
      "applications": 5,
      "total_days": 20
    }
  ],
  "department_leave": [
    {
      "department": "Engineering",
      "employee_count": 5,
      "total_leave_days": 15
    }
  ],
  "monthly_trend": [
    {
      "month": "2026-02",
      "applications": 5,
      "total_days": 15
    }
  ]
}
```

## Reports Endpoints

### Leave Balance Report
```
GET /reports/leave-balance?department=Engineering&year=2026

Response:
[
  {
    "id": "uuid",
    "employee_code": "EMP001",
    "name": "Rajesh Kumar",
    "department": "Engineering",
    "leave_balances": "EL:55,CL:15,HPL:20"
  }
]
```

### Leave Utilization Report
```
GET /reports/leave-utilization?year=2026

Response:
[
  {
    "employee_code": "EMP001",
    "name": "Rajesh Kumar",
    "leave_type": "EL",
    "entitled_days": 60,
    "taken_days": 5,
    "available_days": 55,
    "utilization_percent": 8.3
  }
]
```

### Department-wise Report
```
GET /reports/department-wise

Response:
[
  {
    "department": "Engineering",
    "employee_count": 5,
    "total_entitled": 300,
    "total_taken": 25,
    "total_available": 275,
    "utilization_percent": 8.3
  }
]
```

## Year-End Endpoints

### Preview Year-End
```
POST /year-end/preview

Response:
{
  "current_year": 2026,
  "next_year": 2027,
  "preview": [
    {
      "employee_code": "EMP001",
      "name": "Rajesh Kumar",
      "leave_type": "EL",
      "current_balance": 25,
      "carry_forward_limit": 30,
      "carry_forward_amount": 25,
      "new_entitlement": 60
    }
  ]
}
```

### Process Year-End
```
POST /year-end/process

Response:
{
  "message": "Year-end processing completed",
  "next_year": 2027
}
```

## Error Responses

All error responses follow this format:
```
{
  "error": "Error message",
  "timestamp": "2026-02-18T10:30:00Z"
}
```

Common HTTP Status Codes
- `200 OK` - Successful request
- `201 Created` - Resource created successfully
- `400 Bad Request` - Invalid request parameters
- `401 Unauthorized` - Missing or invalid authentication token
- `403 Forbidden` - Insufficient permissions
- `404 Not Found` - Resource not found
- `500 Internal Server Error` - Server error
