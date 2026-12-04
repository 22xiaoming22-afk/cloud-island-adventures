import type {MetadataRoute} from 'next';
import {approvedMarketingPaths,SITE_ORIGIN,SITE_INDEXING_ENABLED} from '@/modules/Marketing/seo';

export default function sitemap():MetadataRoute.Sitemap{
 // Only public, indexable canonical pages. Do not invent lastModified dates.
 return SITE_INDEXING_ENABLED?approvedMarketingPaths().map(path=>({url:SITE_ORIGIN+path})):[];
}
