export const getcurrentuserbyid = async (req, res) => {
    try {
        return res.json(req.user)
    } catch (error) {
        return res.status(500).json({ message: `error in the server ${error}` })
    }
}
