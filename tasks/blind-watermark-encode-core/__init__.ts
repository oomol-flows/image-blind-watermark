import type { Context } from "@oomol/types/oocana";
import * as path from "path";
import * as fs from "fs";
import DigitalWatermarking from "digital-watermarking";
import sharp from "sharp";

//#region generated meta
type Inputs = {
    source_image: string;
    watermark_text: string;
    font_size: number | null;
    output_filename: string | null;
    watermark_density: number | null;
    adaptive_layout: boolean;
    enable_preview: boolean;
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
    // Ensure storage directory exists
    const storageDir = '/oomol-driver/oomol-storage';
    if (!fs.existsSync(storageDir)) {
        fs.mkdirSync(storageDir, { recursive: true });
    }

    const sourceImagePath = params.source_image;

    // Generate output filename: use provided name or source filename + "encode"
    let outputFilename: string;
    if (params.output_filename) {
        outputFilename = params.output_filename;
    } else {
        const sourceFilename = path.basename(sourceImagePath, path.extname(sourceImagePath));
        outputFilename = `${sourceFilename}_encode`;
    }

    // Validate source image exists
    if (!fs.existsSync(sourceImagePath)) {
        throw new Error(`Source image not found: ${sourceImagePath}`);
    }

    // Validate watermark text
    if (!params.watermark_text || params.watermark_text.trim() === '') {
        throw new Error("Watermark text cannot be empty");
    }

    const outputPath = path.join(storageDir, `${outputFilename}.png`);

    // Get image dimensions and calculate adaptive parameters
    let adaptiveFontSize = params.font_size || 1.1;
    let repeatedText = params.watermark_text.trim();

    if (params.adaptive_layout) {
        const metadata = await sharp(sourceImagePath).metadata();
        const width = metadata.width || 800;
        const height = metadata.height || 600;
        const imageArea = width * height;

        // Adaptive font size based on image dimensions
        const baseFontSize = params.font_size || 1.1;
        if (imageArea < 500000) { // Small images (< 500K pixels)
            adaptiveFontSize = baseFontSize * 0.8;
        } else if (imageArea > 2000000) { // Large images (> 2M pixels)
            adaptiveFontSize = baseFontSize * 1.5;
        } else {
            adaptiveFontSize = baseFontSize;
        }

        // Improved uniform distribution strategy
        // Add spacers and newlines to create more uniform watermark distribution
        const density = params.watermark_density || 2;
        const baseText = params.watermark_text.trim();

        // Calculate repetitions based on image area and density
        const repetitions = Math.max(3, Math.floor(density * Math.sqrt(imageArea / 50000)));

        // Create uniform distribution pattern with multi-line layout
        const spacer = '    '; // Multiple spaces for horizontal distribution
        const horizontalCount = Math.ceil(Math.sqrt(repetitions)); // Square root for balanced grid
        const verticalCount = Math.ceil(repetitions / horizontalCount);

        let lines: string[] = [];
        for (let v = 0; v < verticalCount; v++) {
            let line: string[] = [];
            for (let h = 0; h < horizontalCount; h++) {
                line.push(baseText);
            }
            lines.push(line.join(spacer));
        }

        repeatedText = lines.join('\n');

        console.log(`Image size: ${width}x${height}, Font size: ${adaptiveFontSize}, Grid: ${horizontalCount}x${verticalCount}, Total repetitions: ${horizontalCount * verticalCount}`);
    }

    // Encode watermark into image with adaptive parameters
    await DigitalWatermarking.transformImageWithText(
        sourceImagePath,
        repeatedText,
        adaptiveFontSize,
        outputPath
    );

    // Verify output file was created
    if (!fs.existsSync(outputPath)) {
        throw new Error("Failed to create encoded image");
    }

    const densityText = params.watermark_density === 3 ? 'dense' :
                        params.watermark_density === 1 ? 'sparse' : 'normal';
    const message = `Successfully encoded ${densityText} watermark "${params.watermark_text}" into image` +
                   (params.adaptive_layout ? ' with adaptive layout' : '');

    // Preview the encoded image if preview is enabled
    if (params.enable_preview) {
        context.preview({
            type: "image",
            data: outputPath
        });
    }

    return {
        encoded_image_path: outputPath,
        success: true,
        message: message
    };
}