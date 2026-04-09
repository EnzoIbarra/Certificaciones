import { S3Client, PutObjectCommand, DeleteObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import crypto from 'crypto';

const s3Client = new S3Client({
  region: process.env.AWS_REGION || 'us-east-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || '',
  },
});

const bucketName = process.env.AWS_S3_BUCKET_NAME || 'certificates-bucket';

/**
 * Uploads a file to S3 storage
 * @param file File buffer or base64 string
 * @param fileName Original file name (used to determine content type)
 * @param folder Folder path within the bucket
 * @returns URL of the uploaded file
 */
export async function uploadFile(
  file: Buffer | string,
  fileName: string,
  folder: string = 'uploads'
): Promise<string> {
  const uniqueId = crypto.randomUUID();
  const extension = fileName.split('.').pop() || '';
  const key = `${folder}/${uniqueId}.${extension}`;
  
  let fileBuffer: Buffer;
  if (typeof file === 'string' && file.includes('base64')) {
    const base64Data = file.split(',')[1] || file;
    fileBuffer = Buffer.from(base64Data, 'base64');
  } else if (typeof file === 'string') {
    fileBuffer = Buffer.from(file);
  } else {
    fileBuffer = file;
  }
  
  const contentType = getContentType(extension);
  
  const uploadParams = {
    Bucket: bucketName,
    Key: key,
    Body: fileBuffer,
    ContentType: contentType,
  };
  
  await s3Client.send(new PutObjectCommand(uploadParams));
  
  const signedUrl = await getSignedUrl(
    s3Client, 
    new GetObjectCommand({ Bucket: bucketName, Key: key }), 
    { expiresIn: 3600 * 24 * 365 }
  );
  
  return signedUrl;
}

/**
 * Deletes a file from S3 storage
 * @param fileUrl URL of the file to delete
 * @returns True if deletion was successful
 */
export async function deleteFile(fileUrl: string): Promise<boolean> {
  try {    const urlParts = new URL(fileUrl);
    const key = urlParts.pathname.substring(1);
    const deleteParams = {
      Bucket: bucketName,
      Key: key,
    };
    
    await s3Client.send(new DeleteObjectCommand(deleteParams));
    return true;
  } catch (error) {
    console.error('Error deleting file:', error);
    return false;
  }
}

/**
 * Generates a pre-signed URL for direct browser uploads
 * @param fileName Original file name
 * @param folder Folder path within the bucket
 * @param contentType Content type of the file
 * @returns Pre-signed URL and the key for the file
 */
export async function getPresignedUploadUrl(
  fileName: string,
  folder: string = 'uploads',
  contentType?: string
): Promise<{ url: string; key: string }> {
  const uniqueId = crypto.randomUUID();
  const extension = fileName.split('.').pop() || '';
  const key = `${folder}/${uniqueId}.${extension}`;
  
  const fileContentType = contentType || getContentType(extension);
  
  const putObjectParams = {
    Bucket: bucketName,
    Key: key,
    ContentType: fileContentType,
  };
  
  const url = await getSignedUrl(
    s3Client, 
    new PutObjectCommand(putObjectParams), 
    { expiresIn: 3600 }
  );
  
  return { url, key };
}

/**
 * Determines the content type based on file extension
 * @param extension File extension
 * @returns Content type string
 */
function getContentType(extension: string): string {
  const contentTypes: Record<string, string> = {
    'jpg': 'image/jpeg',
    'jpeg': 'image/jpeg',
    'png': 'image/png',
    'gif': 'image/gif',
    'pdf': 'application/pdf',
    'svg': 'image/svg+xml',
    'webp': 'image/webp',
    'txt': 'text/plain',
    'html': 'text/html',
    'css': 'text/css',
    'js': 'application/javascript',
    'json': 'application/json',
    'xml': 'application/xml',
    'zip': 'application/zip',
  };
  
  return contentTypes[extension.toLowerCase()] || 'application/octet-stream';
}
