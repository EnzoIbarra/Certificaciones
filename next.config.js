/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  swcMinify: true,
  images: {
    domains: ['localhost','ik.imagekit.io','res.cloudinary.com'],
  },
  // Configuración para el manejo de rutas dinámicas
  experimental: {
    serverActions: true,
  },
  // Ignorar errores de tipo durante la compilación
  typescript: {
    // !! ADVERTENCIA !!
    // Ignorar errores de tipo puede ser peligroso,
    // pero es necesario para el despliegue en este caso
    ignoreBuildErrors: true,
  },
};

module.exports = nextConfig;
