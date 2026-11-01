import type {MetadataRoute} from 'next';
import {SITE_ORIGIN,SITE_INDEXING_ENABLED} from '@/modules/Marketing/seo';

export default function robots():MetadataRoute.Robots{
 // Crawlers must be able to see the private pages' noindex response. Their
 // content remains protected by Auth, never by robots.txt.
 return {rules:{userAgent:'*',allow:'/'},...(SITE_INDEXING_ENABLED?{sitemap:SITE_ORIGIN+'/sitemap.xml'}:{})};
}
