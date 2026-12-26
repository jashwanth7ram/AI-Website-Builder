import cloudinary from "../config/cloudinary.js";

const upload = async (imageurl) => {
    if (!imageurl) {
        throw new Error("No image URL provided")
    }
    try {
        const result = await cloudinary.uploader.upload(imageurl, {
            folder: "users/avatars"
        });
        return {
            url: result.secure_url,
            publicId: result.public_id
        };

    } catch (error) {
        console.error("Cloudinary upload failed:", error);
        throw error;
    }
};
export default upload