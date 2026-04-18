const express = require('express');
const {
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
} = require('../controllers/portalController');
const { protect } = require('../middleware/authMiddleware');
const { requireAdmin } = require('../middleware/adminMiddleware');

const router = express.Router();

router.post('/userlogin/loginportaladmin', loginPortalAdmin);
router.post('/userlogin/forgetpassword', forgetPassword);
router.post('/userlogin/resetpassword', resetPassword);

router.get('/customer/getportaladmins', protect, requireAdmin, getPortalAdmins);
router.get('/customer/getportalcustomers', protect, requireAdmin, getPortalCustomers);
router.post('/customer/saveportalcustomer', protect, requireAdmin, savePortalCustomer);
router.post('/customer/updateportalcustomer', protect, requireAdmin, updatePortalCustomer);
router.get('/customer/getcustomercreditinfo', protect, requireAdmin, getCustomerCreditInfo);

router.get('/utilitie/getallcustomers', protect, requireAdmin, getAllCustomers);
router.get('/utilitie/getcustomerusercat', protect, requireAdmin, getCustomerUserCat);

module.exports = router;
