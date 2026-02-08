"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.multerSharpS3 = multerSharpS3;
const client_s3_1 = require("@aws-sdk/client-s3");
const sharp_1 = __importDefault(require("sharp"));
const streamToBuffer = (stream) => __awaiter(void 0, void 0, void 0, function* () {
    const chunks = [];
    return new Promise((resolve, reject) => {
        stream.on('data', (chunk) => chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)));
        stream.on('end', () => resolve(Buffer.concat(chunks)));
        stream.on('error', reject);
    });
});
function multerSharpS3(options) {
    return {
        _handleFile: function (req, file, cb) {
            return __awaiter(this, void 0, void 0, function* () {
                options.key(req, file, (err, key) => __awaiter(this, void 0, void 0, function* () {
                    if (err || !key)
                        return cb(err || new Error('No key generated'));
                    try {
                        const inputBuffer = file.buffer && file.buffer.length > 0
                            ? file.buffer
                            : yield streamToBuffer(file.stream);
                        if (!inputBuffer || inputBuffer.length === 0) {
                            return cb(new Error('Empty file buffer'));
                        }
                        const compressedBuffer = yield (0, sharp_1.default)(inputBuffer)
                            .resize({ width: 1200, withoutEnlargement: true })
                            .webp({ quality: 80 })
                            .toBuffer();
                        // Upload to S3-compatible storage
                        yield options.s3.send(new client_s3_1.PutObjectCommand({
                            Bucket: options.bucket,
                            Key: key,
                            Body: compressedBuffer,
                            ContentType: 'image/webp',
                        }));
                        // Only return Multer-compatible properties
                        cb(null, {
                            path: `${options.publicUrl}/${key}`,
                            size: compressedBuffer.length,
                            mimetype: 'image/webp',
                            filename: key,
                            buffer: compressedBuffer,
                        });
                    }
                    catch (error) {
                        cb(error);
                    }
                }));
            });
        },
        _removeFile: function (req, file, cb) {
            cb(null);
        },
    };
}
