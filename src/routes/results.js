const express = require("express");
const router  = express.Router();
const { submitExam, getMyResults, getAllResults, markTheory } = require("../controllers/resultController");
const { protect, adminOnly } = require("../middleware/auth");

router.post("/",              protect,              submitExam);
router.get("/me",             protect,              getMyResults);
router.get("/",               protect, adminOnly,   getAllResults);
router.put("/:id/mark",       protect, adminOnly,   markTheory);

module.exports = router;
