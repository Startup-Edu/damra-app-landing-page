// Preloaded into the e2e API process: replaces every nodemailer transport with
// nodemailer's built-in JSON transport, so tests never send real email.
const path = require("node:path")
const nodemailer = require(require.resolve("nodemailer", { paths: [path.resolve(__dirname, "../../damra-app-api")] }))
const original = nodemailer.createTransport.bind(nodemailer)
nodemailer.createTransport = () => original({ jsonTransport: true })
console.log("[e2e] email sending disabled (nodemailer jsonTransport)")
