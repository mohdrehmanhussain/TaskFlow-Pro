const mongoose = require('mongoose');

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

const isValidEmail = (email) => /^\S+@\S+\.\S+$/.test(String(email || '').trim());

const avatarColors = [
  '#7c3aed',
  '#6366f1',
  '#3b82f6',
  '#06b6d4',
  '#10b981',
  '#ec4899',
  '#f59e0b',
  '#8b5cf6',
];

const pickRandomColor = () => avatarColors[Math.floor(Math.random() * avatarColors.length)];

const escapeRegex = (str) => String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

module.exports = {
  isValidObjectId,
  isValidEmail,
  avatarColors,
  pickRandomColor,
  escapeRegex,
};
