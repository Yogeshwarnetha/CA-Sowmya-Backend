// This file provides a Multer storage engine that compresses images using sharp before uploading to S3-compatible storage (e.g., Cloudflare R2)
import { StorageEngine } from 'multer';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import sharp from 'sharp';
import { Request } from 'express';

const streamToBuffer = async (stream: NodeJS.ReadableStream): Promise<Buffer> => {
  const chunks: Buffer[] = [];
  return new Promise<Buffer>((resolve, reject) => {
    stream.on('data', (chunk) => chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)));
    stream.on('end', () => resolve(Buffer.concat(chunks)));
    stream.on('error', reject);
  });
};

interface MulterSharpS3Options {
  s3: S3Client;
  bucket: string;
  key: (req: Request, file: Express.Multer.File, cb: (error: Error | null, key?: string) => void) => void;
  publicUrl: string;
}

export function multerSharpS3(options: MulterSharpS3Options): StorageEngine {
  return {
    _handleFile: async function (req, file, cb) {
      options.key(req, file, async (err, key) => {
        if (err || !key) return cb(err || new Error('No key generated'));
        try {
          const inputBuffer: Buffer = file.buffer && file.buffer.length > 0
            ? file.buffer
            : await streamToBuffer(file.stream);
          if (!inputBuffer || inputBuffer.length === 0) {
            return cb(new Error('Empty file buffer'));
          }
          const compressedBuffer = await sharp(inputBuffer)
            .resize({ width: 1200, withoutEnlargement: true })
            .webp({ quality: 80 })
            .toBuffer();
          // Upload to S3-compatible storage
          await options.s3.send(
            new PutObjectCommand({
              Bucket: options.bucket,
              Key: key,
              Body: compressedBuffer,
              ContentType: 'image/webp',
            })
          );
          // Only return Multer-compatible properties
          cb(null, {
            path: `${options.publicUrl}/${key}`,
            size: compressedBuffer.length,
            mimetype: 'image/webp',
            filename: key,
            buffer: compressedBuffer,
          });
        } catch (error) {
          cb(error as Error);
        }
      });
    },
    _removeFile: function (req, file, cb) {
      cb(null);
    },
  };
}
