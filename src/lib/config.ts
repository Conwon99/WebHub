// Configuration for environment-specific URLs and settings
export const getBaseUrl = () => {
  // Check for environment variable first
  const productionDomain = import.meta.env.VITE_PRODUCTION_DOMAIN;
  const developmentDomain = import.meta.env.VITE_DEVELOPMENT_DOMAIN;
  
  // Always use environment variable if available
  if (productionDomain && process.env.NODE_ENV === 'production') {
    return productionDomain;
  }
  
  if (developmentDomain && process.env.NODE_ENV === 'development') {
    return developmentDomain;
  }
  
  // Fallback to window.location.origin if in browser
  if (typeof window !== 'undefined') {
    return window.location.origin;
  }
  
  // Final fallback
  return process.env.NODE_ENV === 'production' 
    ? 'https://revucapturestaging.netlify.app'
    : 'http://localhost:8080';
};

// For authentication redirects, we need to ensure we're using the correct domain
export const getAuthRedirectUrl = () => {
  const productionDomain = import.meta.env.VITE_PRODUCTION_DOMAIN;
  const developmentDomain = import.meta.env.VITE_DEVELOPMENT_DOMAIN;
  
  // Always use environment variable if available
  if (productionDomain && process.env.NODE_ENV === 'production') {
    return productionDomain;
  }
  
  if (developmentDomain && process.env.NODE_ENV === 'development') {
    return developmentDomain;
  }
  
  // Check if we're in development
  if (process.env.NODE_ENV === 'development') {
    return 'http://localhost:8080';
  }
  
  // In production, use window.location.origin or fallback
  if (typeof window !== 'undefined') {
    return window.location.origin;
  }
  
  // Final fallback
  return 'https://revucapturestaging.netlify.app';
};

// Environment-specific configuration
export const config = {
  baseUrl: getBaseUrl(),
  authRedirectUrl: getAuthRedirectUrl(),
  isDevelopment: process.env.NODE_ENV === 'development',
  isProduction: process.env.NODE_ENV === 'production',
};
