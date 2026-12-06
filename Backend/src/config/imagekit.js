import "dotenv/config";
import ImageKit from "imagekit";

console.log("ImageKit ENV check:", {
  publicPrefix: process.env.IMAGEKIT_PUBLIC_KEY?.slice(0, 10),
  privatePrefix: process.env.IMAGEKIT_PRIVATE_KEY?.slice(0, 11),
  privateLength: process.env.IMAGEKIT_PRIVATE_KEY?.length,
  endpoint: process.env.IMAGEKIT_URL_ENDPOINT,
});

const imagekit = new ImageKit({
  publicKey: process.env.IMAGEKIT_PUBLIC_KEY?.trim(),
  privateKey: process.env.IMAGEKIT_PRIVATE_KEY?.trim(),
  urlEndpoint: process.env.IMAGEKIT_URL_ENDPOINT?.trim(),
});

export default imagekit;