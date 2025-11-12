const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');

const app = express();

// Middleware
app.use(cors());
app.use(bodyParser.urlencoded({ extended: false }));
app.use(bodyParser.json());
app.use(express.static('public'));

// Local storage using arrays
let users = [];
let exercises = [];
let userIdCounter = 1;

// Create a new user
app.post('/api/users', (req, res) => {
  const { username } = req.body;
  
  if (!username) {
    return res.status(400).json({ error: 'Username is required' });
  }

  // Check if username already exists
  const existingUser = users.find(user => user.username === username);
  if (existingUser) {
    return res.json(existingUser);
  }

  const newUser = {
    username,
    _id: userIdCounter.toString()
  };

  users.push(newUser);
  userIdCounter++;
  
  res.json(newUser);
});

// Get all users
app.get('/api/users', (req, res) => {
  res.json(users);
});

app.post('/api/users/:_id/exercises', (req, res) => {
  const { _id } = req.params;
  let { description, duration, date } = req.body;

  if (!description || !duration) {
    return res.status(400).json({ error: 'Description and duration are required' });
  }

  const user = users.find(u => u._id === _id);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  duration = parseInt(duration);
  if (isNaN(duration) || duration <= 0) {
    return res.status(400).json({ error: 'Duration must be a positive number' });
  }

  let exerciseDate;
  if (date) {
    exerciseDate = new Date(date);
    if (isNaN(exerciseDate.getTime())) {
      return res.status(400).json({ error: 'Invalid date format' });
    }
  } else {
    exerciseDate = new Date();
  }

  const exercise = {
    userId: _id,
    description: String(description),
    duration: Number(duration),
    date: exerciseDate
  };

  exercises.push(exercise);

  // FIXED: Return the exact format expected
  res.json({
    _id: user._id,
    username: user.username,
    description: exercise.description,
    duration: exercise.duration,
    date: exercise.date.toDateString()
  });
});

app.get('/api/users/:_id/logs', (req, res) => {
  const { _id } = req.params;
  const { from, to, limit } = req.query;

  const user = users.find(u => u._id === _id);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  // Get ALL exercises for this user first (before filtering)
  let userExercises = exercises.filter(ex => ex.userId === _id);

  // Apply date filters
  if (from) {
    const fromDate = new Date(from);
    userExercises = userExercises.filter(ex => new Date(ex.date) >= fromDate);
  }

  if (to) {
    const toDate = new Date(to);
    userExercises = userExercises.filter(ex => new Date(ex.date) <= toDate);
  }

  // Store the filtered exercises before applying limit
  const filteredExercises = [...userExercises];

  // Apply limit only to the response, not the count
  if (limit) {
    const limitNum = parseInt(limit);
    userExercises = userExercises.slice(0, limitNum);
  }

  const log = userExercises.map(exercise => ({
    description: String(exercise.description),
    duration: Number(exercise.duration),
    date: new Date(exercise.date).toDateString()
  }));

  res.json({
    username: user.username,
    count: filteredExercises.length, // Count should reflect all matching exercises, not just limited ones
    _id: user._id,
    log: log
  });
});

// Home route
app.get('/', (req, res) => {
  res.sendFile(__dirname + '/views/index.html');
});
const listener = app.listen(process.env.PORT || 3000, () => {
  console.log('Your app is listening on port ' + listener.address().port)
})
