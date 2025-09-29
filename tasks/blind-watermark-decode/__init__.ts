import type { Context } from "@oomol/types/oocana";
import * as path from "path";
import * as fs from "fs";
import DigitalWatermarking from "digital-watermarking";

//#region generated meta
type Inputs = {
    watermarked_image: string;
    output_filename: string | null;
};

type Outputs = {
    decoded_image_path: string;
    extracted_text: string;
    success: boolean;
    message: string;
};
//#endregion

export default async function(
    params: Inputs,
    context: Context<Inputs, Outputs>
): Promise<Outputs> {
    try {
        // Ensure storage directory exists
        const storageDir = '/oomol-driver/oomol-storage';
        if (!fs.existsSync(storageDir)) {
            fs.mkdirSync(storageDir, { recursive: true });
        }

        const watermarkedImagePath = params.watermarked_image;
        const outputFilename = params.output_filename || "decoded_image";

        // Validate watermarked image exists
        if (!fs.existsSync(watermarkedImagePath)) {
            throw new Error(`Watermarked image not found: ${watermarkedImagePath}`);
        }

        const decodedPath = path.join(storageDir, `${outputFilename}.png`);

        // Extract watermark text from the image
        const result = await DigitalWatermarking.getTextFormImage(watermarkedImagePath, decodedPath);
        const extractedText = typeof result === 'string' ? result : String(result || '');

        // Verify decoded image was created
        if (!fs.existsSync(decodedPath)) {
            console.warn("Decoded image file was not created, but extraction may have succeeded");
        }

        const hasWatermark = extractedText && extractedText.trim() !== '';
        const message = hasWatermark
            ? `Successfully extracted watermark: "${extractedText}"`
            : "No watermark found in the image";

        // Preview the decoded image if it exists
        if (fs.existsSync(decodedPath)) {
            context.preview({
                type: "image",
                data: decodedPath
            });
        }

        return {
            decoded_image_path: decodedPath,
            extracted_text: extractedText,
            success: true,
            message: message
        };

    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);

        return {
            decoded_image_path: "",
            extracted_text: "",
            success: false,
            message: `Decoding failed: ${errorMessage}`
        };
    }
}