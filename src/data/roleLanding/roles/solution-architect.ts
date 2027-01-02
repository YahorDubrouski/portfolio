import type { RoleLandingConfig } from '../types';

export const solutionArchitectLandingConfig: RoleLandingConfig = {
    outcomeIds: [
        'outcome-mongodb-postgres-migration-30pct-2025',
        'outcome-subscriber-reliability-scaling-2027',
        'outcome-bigquery-api-v2-cost-reduction-2025',
    ],
    outcomesPageIds: [
        'outcome-mongodb-postgres-migration-30pct-2025',
        'outcome-subscriber-reliability-scaling-2027',
        'outcome-bigquery-api-v2-cost-reduction-2025',
        'outcome-lead-gen-platform-2026',
        'outcome-netsuite-payment-integration-2027',
        'outcome-bq-to-airbyte-migration-2027',
        'outcome-metabase-monitoring-2027',
        'outcome-puravita-monorepo-migration',
        'outcome-provider-integration-tests-ci-2027',
        'outcome-infrastructure-cost-retention-2026',
    ],
    reviewsPageIds: [
        'review-upwork-aws-devops-2025',
        'review-linkedin-zhivitsky-2024',
        'review-linkedin-karkusha-2021',
    ],
    reviewIds: [
        'review-upwork-aws-devops-2025',
        'review-linkedin-zhivitsky-2024',
        'review-linkedin-karkusha-2021',
    ],
    projectIds: [
        'terraform-aws-infrastructure',
        'aws-scalable-web-application',
        'arch-decisions',
        'kubernetes-cluster-showcase',
    ],
    projectsPageSections: [
        {
            key: 'flagship',
            projectIds: [
                'terraform-aws-infrastructure',
                'arch-decisions',
                'kubernetes-cluster-showcase',
                'aws-scalable-web-application',
            ],
        },
        {
            key: 'awsPatterns',
            projectIds: [
                'aws-scalable-web-application',
                'aws-real-time-data-processing',
                'aws-serverless-application',
            ],
        },
        {
            key: 'iacCiCd',
            projectIds: [
                'terraform-ci-cd',
                'kubernetes-cluster-showcase',
                'jenkins-database-backup-pipelines',
                'ci-showcase',
            ],
        },
    ],
    integrationCategoryIds: ['infrastructure-devops', 'crm-marketing-analytics', 'data-stores'],
    integrationsPageCategoryIds: [
        'infrastructure-devops',
        'crm-marketing-analytics',
        'data-stores',
        'commerce-billing-subscriptions',
        'observability',
        'ecommerce-maps',
    ],
    certificateIds: [
        'AWS Certified Solutions Architect – Associate',
        'Terraform Associate',
        'Enterprise Patterns',
        'Udemy Certified Kubernetes Administrator CKA',
    ],
    showPrinciples: true,
    showIntegrations: true,
    showCertificates: true,
    footerProofExclude: ['reviews', 'experience'],
};
