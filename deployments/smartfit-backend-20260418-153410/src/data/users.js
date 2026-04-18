const users = [
  {
    name: 'rasindu',
    email: 'rasindunethmina322@gmail.com',
    password: 'password123', // Will be hashed in seeder
    isAdmin: true,
  },
  {
    name: 'John Doe',
    email: 'john@example.com',
    password: 'password123',
    isAdmin: false,
  },
  {
    name: 'Sarah Smith',
    email: 'sarah@example.com',
    password: 'password123',
    isAdmin: false,
  },
  {
    name: 'FitApp Admin 2',
    email: 'admin2@fitapp.com',
    password: 'password123',
    isAdmin: true,
  },
];

module.exports = users;
