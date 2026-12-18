const express = require('express');
const crypto = require('crypto');
const User = require('../models/User');
const { sendPasswordResetEmail } = require('../lib/mailer');
const router = express.Router();

router.get('/signup', (req, res) => res.render('signup', { error: null }));

router.post('/signup', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password || password.length < 6) {
      return res.render('signup', { error: 'Fill every field. Password must be at least 6 characters.' });
    }
    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) {
      return res.render('signup', { error: 'That email is already registered.' });
    }
    const user = await User.create({ name, email, password });
    req.session.userId = user._id;
    res.redirect('/');
  } catch (err) {
    console.error(err);
    res.render('signup', { error: 'Something went wrong. Please try again.' });
  }
});

router.get('/login', (req, res) => res.render('login', { error: null, message: req.query.reset ? 'Password updated. Please log in.' : null }));

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: (email || '').toLowerCase() });
    if (!user || !(await user.matchPassword(password || ''))) {
      return res.render('login', { error: 'Wrong email or password.', message: null });
    }
    req.session.userId = user._id;
    res.redirect('/');
  } catch (err) {
    console.error(err);
    res.render('login', { error: 'Something went wrong. Please try again.', message: null });
  }
});

// Forgot password form
router.get('/forgot-password', (req, res) => {
  res.render('forgot-password', { error: null, message: null });
});

// Send password reset link
router.post('/forgot-password', async (req, res) => {
  try {
    const email = (req.body.email || '').trim().toLowerCase();
    if (!email) {
      return res.render('forgot-password', {
        error: 'Please enter your email address.',
        message: null,
      });
    }

    const user = await User.findOne({ email });
    if (user) {
      const rawToken = crypto.randomBytes(32).toString('hex');
      const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

      user.resetPasswordToken = tokenHash;
      user.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
      await user.save();

      const baseUrl = process.env.BASE_URL || `${req.protocol}://${req.get('host')}`;
      const resetUrl = `${baseUrl}/reset-password/${rawToken}`;

      await sendPasswordResetEmail({
        to: user.email,
        name: user.name,
        resetUrl,
      });
    }

    return res.render('forgot-password', {
      error: null,
      message: 'If an account exists with that email, we have sent a password reset link.',
    });
  } catch (err) {
    console.error('Forgot password error:', err.message);
    return res.render('forgot-password', {
      error: 'Could not send reset email right now. Please try again.',
      message: null,
    });
  }
});

// Reset password form
router.get('/reset-password/:token', async (req, res) => {
  const tokenHash = crypto.createHash('sha256').update(req.params.token).digest('hex');
  const user = await User.findOne({
    resetPasswordToken: tokenHash,
    resetPasswordExpires: { $gt: Date.now() },
  });

  if (!user) {
    return res.render('reset-password', {
      token: null,
      error: 'This password reset link is invalid or has expired.',
    });
  }

  return res.render('reset-password', { token: req.params.token, error: null });
});

// Save new password
router.post('/reset-password/:token', async (req, res) => {
  try {
    const { password, confirmPassword } = req.body;
    if (!password || password.length < 6) {
      return res.render('reset-password', {
        token: req.params.token,
        error: 'Password must be at least 6 characters.',
      });
    }
    if (password !== confirmPassword) {
      return res.render('reset-password', {
        token: req.params.token,
        error: 'Passwords do not match.',
      });
    }

    const tokenHash = crypto.createHash('sha256').update(req.params.token).digest('hex');
    const user = await User.findOne({
      resetPasswordToken: tokenHash,
      resetPasswordExpires: { $gt: Date.now() },
    });

    if (!user) {
      return res.render('reset-password', {
        token: null,
        error: 'This password reset link is invalid or has expired.',
      });
    }

    user.password = password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    return res.redirect('/login?reset=1');
  } catch (err) {
    console.error('Reset password error:', err.message);
    return res.render('reset-password', {
      token: req.params.token,
      error: 'Something went wrong resetting your password.',
    });
  }
});

router.post('/logout', (req, res) => {
  req.session.destroy(() => res.redirect('/'));
});

module.exports = router;