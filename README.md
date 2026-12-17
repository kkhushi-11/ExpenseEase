# ExpenseEase – Personal Finance & Expense Tracker

ExpenseEase is a full-stack personal finance management application designed to help users track income, manage expenses, set budgets, monitor savings goals, and understand their spending habits through visual analytics.

## Features

- **User Authentication:** Secure signup and login using JWT and password hashing.
- **Dashboard:** View total balance, income, expenses, and recent transactions.
- **Transaction Management:** Add, edit, delete, and manage income and expense records.
- **Budget Management:** Create and monitor spending budgets.
- **Savings Goals:** Set financial goals and track progress.
- **Recurring Transactions:** Manage regularly occurring financial entries.
- **Analytics:** Visualize spending patterns through interactive charts.
- **Reports:** Generate financial summaries and reports.
- **Responsive Design:** Use the application across desktop, tablet, and mobile screens.
- **Dark and Light Mode:** Switch between visual themes.

## Tech Stack

**Frontend**
- React.js
- Vite
- JavaScript
- CSS
- Recharts

**Backend**
- Node.js
- Express.js
- REST APIs
- JWT Authentication
- bcryptjs

**Database**
- MongoDB
- Mongoose

**Tools**
- Git and GitHub
- VS Code
- Postman

## Project Structure

```text
ExpenseEase/
├── backend/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── server.js
│   └── package.json
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── services/
│   │   ├── utils/
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── package.json
│
└── README.md
```

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/kkhushi-11/ExpenseEase.git
cd ExpenseEase
```

### 2. Setup Backend

```bash
cd backend
npm install
```

Create a `.env` file inside the backend folder:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key
```

Start the backend:

```bash
npm run dev
```

### 3. Setup Frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the local URL displayed by Vite in your browser.

## Security

- Passwords are hashed before storage.
- JWT is used for authentication.
- Protected APIs restrict access to authenticated users.
- User-specific transactions are separated.
- Environment variables are excluded from version control.

## Future Improvements

- Live deployment
- Advanced financial insights
- Enhanced reporting and data visualization
- Additional financial planning tools

## Author

**Khushi Chaudhary**

B.Tech – Computer Science and Design

GitHub: [kkhushi-11](https://github.com/kkhushi-11)

---

If you find this project useful, feel free to explore the repository and share your feedback!
## Screenshots

### Dashboard

![ExpenseEase Dashboard](screenshots/dashboard.png)