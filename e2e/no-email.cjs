// Preloaded into the e2e API process: replaces every nodemailer transport with
// nodemailer's built-in JSON transport, so tests never send real email. The last
// message is kept in a file, so a test can open the link a player would get.
const fs = require("node:fs")
const path = require("node:path")
const nodemailer = require(require.resolve("nodemailer", { paths: [path.resolve(__dirname, "../../damra-app-api")] }))
const original = nodemailer.createTransport.bind(nodemailer)
nodemailer.createTransport = () => {
  const transport = original({ jsonTransport: true })
  const send = transport.sendMail.bind(transport)
  transport.sendMail = (mail, ...rest) => {
    if (process.env.E2E_MAIL_FILE) fs.writeFileSync(process.env.E2E_MAIL_FILE, JSON.stringify({ to: mail.to, text: mail.text }))
    return send(mail, ...rest)
  }
  return transport
}
console.log("[e2e] email sending disabled (nodemailer jsonTransport)")
