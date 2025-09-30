import type { Context } from "@oomol/types/oocana";
import * as path from "path";
import * as fs from "fs";
import DigitalWatermarking from "digital-watermarking";

//#region generated meta
type Inputs = {
    watermarked_image: string;
    output_filename: string | null;
    enable_preview: boolean;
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
    // Ensure storage directory exists
    const storageDir = '/oomol-driver/oomol-storage';
    if (!fs.existsSync(storageDir)) {
        fs.mkdirSync(storageDir, { recursive: true });
    }

    const watermarkedImagePath = params.watermarked_image;

    // Generate output filename: use provided name or source filename + "decode"
    let outputFilename: string;
    if (params.output_filename) {
        outputFilename = params.output_filename;
    } else {
        const sourceFilename = path.basename(watermarkedImagePath, path.extname(watermarkedImagePath));
        outputFilename = `${sourceFilename}_decode`;
    }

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

    // Preview the decoded image if it exists and preview is enabled
    if (params.enable_preview && fs.existsSync(decodedPath)) {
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
}