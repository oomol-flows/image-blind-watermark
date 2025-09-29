import type { Context } from "@oomol/types/oocana";
import * as path from "path";
import * as fs from "fs";
import DigitalWatermarking from "digital-watermarking";

//#region generated meta
type Inputs = {
    source_image: string;
    watermark_text: string;
    font_size: number | null;
    output_filename: string | null;
};
type Outputs = {
    encoded_image_path: string;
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

        const sourceImagePath = params.source_image;
        const outputFilename = params.output_filename || "encoded_image";
        const fontSize = params.font_size || 1.1;

        // Validate source image exists
        if (!fs.existsSync(sourceImagePath)) {
            throw new Error(`Source image not found: ${sourceImagePath}`);
        }

        // Validate watermark text
        if (!params.watermark_text || params.watermark_text.trim() === '') {
            throw new Error("Watermark text cannot be empty");
        }

        const outputPath = path.join(storageDir, `${outputFilename}.png`);

        // Encode watermark into image
        await DigitalWatermarking.transformImageWithText(
            sourceImagePath,
            params.watermark_text.trim(),
            fontSize,
            outputPath
        );

        // Verify output file was created
        if (!fs.existsSync(outputPath)) {
            throw new Error("Failed to create encoded image");
        }

        const message = `Successfully encoded watermark "${params.watermark_text}" into image`;

        // Preview the encoded image
        context.preview({
            type: "image",
            data: outputPath
        });

        return {
            encoded_image_path: outputPath,
            success: true,
            message: message
        };

    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);

        return {
            encoded_image_path: "",
            success: false,
            message: `Encoding failed: ${errorMessage}`
        };
    }
}