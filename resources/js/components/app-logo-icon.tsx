import type { ImgHTMLAttributes } from 'react';

export default function AppLogoIcon({
    alt = 'SmartLib',
    ...props
}: ImgHTMLAttributes<HTMLImageElement>) {
    return <img {...props} src="/smartlib-seal.png" alt={alt} />;
}
