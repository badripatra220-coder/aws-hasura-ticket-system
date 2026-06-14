# Kubernetes deployment

The base manifests include StatefulSets, Deployments, Services, migration Jobs, metadata Job, Ingress, resource limits, probes, security contexts, disruption budgets, and network policies.

Before deployment:

1. Build and push the custom images referenced in the manifests.
2. Replace `your-org` and `support.example.com`.
3. Create `support-desk-secrets` from a secure secret manager; do not apply `secrets.example.yaml` unchanged.
4. Provision the TLS secret and a StorageClass suitable for persistent volumes.
5. Apply the namespace and secrets, then run `kubectl apply -k kubernetes/base`.

For the single-node k3s learning environment, reduce replicas to one and remove PodDisruptionBudgets. The base manifests represent code-level production defaults, not a free-tier sizing recommendation.
