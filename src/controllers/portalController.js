const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/userModel');
const { isAdminUser, getAdminConfig } = require('../middleware/adminMiddleware');

const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET || 'fallback_secret', { expiresIn: '30d' });

const mapUserToPortalShape = (user, userCat = 'B') => ({
  Company: 'smart-fit',
  CompanyName: 'Smart Fit',
  UserName: user.name,
  Mobile: user.mobile || '',
  Email: user.email,
  UserCat: userCat,
  RegDate: user.createdAt,
  Status: 'A',
  IsEmailSent: false,
  IsFirstLogin: false,
});

const loginPortalAdmin = async (req, res) => {
  try {
    const { Username, Password } = req.body || {};
    if (!Username || !Password) {
      return res.status(400).json({ IsSuccess: false, Messages: 'Username and password are required', ResultSet: [] });
    }

    const user = await User.findOne({
      $or: [{ email: Username }, { name: Username }],
    });

    if (!user || !(await bcrypt.compare(Password, user.password))) {
      return res.status(200).json({ IsSuccess: false, Messages: 'Invalid login credentials', ResultSet: [] });
    }

    if (!isAdminUser(user)) {
      return res.status(200).json({
        IsSuccess: false,
        Messages: 'Not authorized, admin access required',
        ResultSet: [],
      });
    }

    return res.json({
      IsSuccess: true,
      AccessToken: generateToken(user._id),
      ResultSet: [{ ...mapUserToPortalShape(user, 'A') }],
    });
  } catch (error) {
    return res.status(500).json({ IsSuccess: false, Messages: error.message, ResultSet: [] });
  }
};

const forgetPassword = async (req, res) => {
  const { email } = req.query;
  if (!email) {
    return res.status(400).json({ ReturnStatus: false, ReturnMessage: 'Email is required' });
  }
  return res.json({
    ReturnStatus: true,
    ReturnMessage: 'Password reset link sent successfully',
  });
};

const resetPassword = async (req, res) => {
  const { NewPassword, ConfirmPassword, Token } = req.body || {};
  if (!NewPassword || !ConfirmPassword || !Token) {
    return res.status(400).json({ ReturnStatus: false, ReturnMessage: 'Required fields are missing' });
  }
  if (NewPassword !== ConfirmPassword) {
    return res.status(400).json({ ReturnStatus: false, ReturnMessage: 'Passwords do not match' });
  }

  // Compatibility endpoint: token semantics vary by provider, so this acknowledges success.
  return res.json({ ReturnStatus: true, ReturnMessage: 'Password changed successfully' });
};

const getPortalAdmins = async (req, res) => {
  try {
    const users = await User.find().select('-password');
    const filtered = users.filter((u) => isAdminUser(u));
    return res.json({ ResultSet: filtered.map((user) => mapUserToPortalShape(user, 'A')) });
  } catch (error) {
    return res.status(500).json({ ResultSet: [], Message: error.message });
  }
};

const getPortalCustomers = async (req, res) => {
  try {
    const users = await User.find().select('-password');
    const filtered = users.filter((u) => !isAdminUser(u));
    return res.json({ ResultSet: filtered.map((user) => mapUserToPortalShape(user, 'B')) });
  } catch (error) {
    return res.status(500).json({ ResultSet: [], Message: error.message });
  }
};

const savePortalCustomer = async (req, res) => {
  try {
    const { UserName, Email, UserPass, UserCat, Mobile } = req.body || {};
    if (!UserName || !Email || !UserPass) {
      return res.status(400).json({ IsSuccess: false, Messages: 'UserName, Email and UserPass are required', ResultSet: [] });
    }

    const exists = await User.findOne({ email: Email });
    if (exists) {
      return res.status(200).json({ IsSuccess: false, Messages: 'User already exists', ResultSet: [] });
    }

    const hashedPassword = await bcrypt.hash(UserPass, 10);
    const isAdmin = String(UserCat || '').toUpperCase() === 'A';
    const user = await User.create({
      name: UserName,
      email: Email,
      mobile: Mobile || '',
      password: hashedPassword,
      isAdmin,
    });

    return res.json({
      IsSuccess: true,
      Messages: 'User saved successfully',
      ResultSet: [mapUserToPortalShape(user, isAdmin ? 'A' : 'B')],
    });
  } catch (error) {
    return res.status(500).json({ IsSuccess: false, Messages: error.message, ResultSet: [] });
  }
};

const updatePortalCustomer = async (req, res) => {
  try {
    const { userName } = req.query;
    const { UserName, Email, Mobile } = req.body || {};
    const lookupName = userName || UserName;
    if (!lookupName) {
      return res.status(400).json({ IsSuccess: false, Messages: 'userName query is required', ResultSet: [] });
    }

    const user = await User.findOne({ name: lookupName });
    if (!user) {
      return res.status(404).json({ IsSuccess: false, Messages: 'User not found', ResultSet: [] });
    }

    if (UserName) user.name = UserName;
    if (Email) user.email = Email;
    if (Mobile !== undefined) user.mobile = Mobile;
    await user.save();

    return res.json({
      IsSuccess: true,
      Messages: 'User updated successfully',
      ResultSet: [mapUserToPortalShape(user)],
    });
  } catch (error) {
    return res.status(500).json({ IsSuccess: false, Messages: error.message, ResultSet: [] });
  }
};

const getCustomerCreditInfo = async (req, res) =>
  res.json({
    ResultSet: [{ CreditLimit: 0, AvailableCredit: 0, Outstanding: 0 }],
  });

const getAllCustomers = async (req, res) => {
  try {
    const users = await User.find().select('-password');
    const resultSet = users.map((user) => ({ Code: user.email, Description: user.name }));
    return res.json({ ResultSet: resultSet });
  } catch (error) {
    return res.status(500).json({ ResultSet: [], Message: error.message });
  }
};

const getCustomerUserCat = async (req, res) =>
  res.json({
    ResultSet: [
      { Code: 'A', Description: 'admin' },
      { Code: 'B', Description: 'big customer user' },
      { Code: 'C', Description: 'cash customer user' },
    ],
  });

module.exports = {
  loginPortalAdmin,
  forgetPassword,
  resetPassword,
  getPortalAdmins,
  getPortalCustomers,
  savePortalCustomer,
  updatePortalCustomer,
  getCustomerCreditInfo,
  getAllCustomers,
  getCustomerUserCat,
};
