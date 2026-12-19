# EIW Automation Releases

Copyright © 2026 James Dang – EIW. All rights reserved.

## Tiếng Việt

Kho phân phối chính thức của EIW. Mở mục **Releases** của kho và tải tệp trong **Assets**. RelayWork 2.4 là phần mềm miễn phí vẽ và mô phỏng mạch điện, mở trực tiếp trong trình duyệt và chạy offline. Gói đầy đủ có Help Center VI/EN, 85 mục tra cứu và 20 bài thực hành. Tám PDF VI/EN có gói tải riêng. Xem LICENSE và đối chiếu SHA-256 trước khi chia sẻ nguyên gói.

EIW Automation Community chia sẻ công cụ và kiến thức kỹ thuật cho các sản phẩm EIW. Đóng góp từ thiện là lựa chọn tự nguyện và không ảnh hưởng quyền sử dụng. Kết quả mô phỏng cần được kiểm tra độc lập trước khi áp dụng cho hệ thống điện thực tế.

## English

The distribution repository for EIW products. Open the repository’s **Releases** section and download files from **Assets**. RelayWork 2.4 is free electrical drawing and simulation software that opens directly in a browser and runs offline. The full package includes Vietnamese and English Help, 85 device entries and 20 practical lessons. Eight PDFs across both languages are available as a separate download. Consult LICENSE and verify SHA-256 before sharing the complete package.

EIW Automation Community shares tools and knowledge across EIW products. Charitable giving is voluntary and has no effect on software access. Simulation results require independent verification before use in real electrical systems.

## AI-Assisted Design

Thiết kế mạch điều khiển với sự hỗ trợ của AI. Nhập yêu cầu bằng ngôn ngữ tự nhiên, tạo prompt trong RelayWork, tự gửi cho công cụ AI bên ngoài rồi nhập văn bản kết quả để dựng, chỉnh sửa và mô phỏng mạch được hỗ trợ. RelayWork không cần API key. Dịch vụ bên ngoài có thể yêu cầu Internet, tài khoản hoặc phí.

AI-assisted control circuit design. Describe your requirements, generate a prompt in RelayWork, send it to an external AI tool and import its plain-text result to create, edit and simulate supported circuits. RelayWork requires no API key. The external service may require Internet access, an account or payment.

## YouTube

Kênh YouTube [Điện tử - Góc nhìn NGƯỜI ĐI LÀM](https://www.youtube.com/channel/UCnOXtGtYjDxmeWewhJpr22A) chia sẻ kiến thức về điện, điện tử và tự động hóa. Video hướng dẫn RelayWork đang được chuẩn bị. Video YouTube cần kết nối Internet.

The YouTube channel [Điện tử - Góc nhìn NGƯỜI ĐI LÀM](https://www.youtube.com/channel/UCnOXtGtYjDxmeWewhJpr22A) shares electrical engineering, electronics and automation resources. RelayWork tutorials are in preparation. YouTube videos require an Internet connection.

## Website deployment

The website runs as static files on NGINX at the domain root. No build framework, database or persistent volume is required. Release downloads still use GitHub.

### Local preview

From the repository root, run the following commands with Docker.

```sh
docker build -t eiw-site:local .
docker run --rm --read-only --tmpfs /tmp -p 127.0.0.1:8080:8080 eiw-site:local
```

Open [the homepage](http://localhost:8080/) or [the English site](http://localhost:8080/en/). Git tracks two Help pages that differ only by directory case. Use a case-sensitive checkout (such as Linux CI) to preserve both versions. If the checkout merges them, the image serves the available page at both URLs.

### Kubernetes

Set `IMAGE` to a registry path your cluster can pull from and use a unique tag for each release. Sign in to that registry and check your kubectl context and namespace before applying. The example builds for both x86-64 and ARM64 nodes.

```sh
IMAGE=registry.example.com/eiw-site:v1
docker buildx build --platform linux/amd64,linux/arm64 -t "$IMAGE" --push .
kubectl config current-context
kubectl set image --local -f k8s/deployment.yaml web="$IMAGE" -o yaml | kubectl apply -f -
kubectl apply -f k8s/service.yaml
kubectl rollout status deployment/eiw-site
kubectl port-forward service/eiw-site 8080:80
```

For a local cluster with `eiw-site:local` already loaded on each node, use `kubectl apply -k k8s` instead of the registry and apply steps above.

The Deployment runs two non-root replicas with a read-only filesystem and temporary storage at `/tmp`. The ClusterIP Service exposes port 80 inside the cluster. For public access, route your HTTPS Ingress or Gateway at `/` to `eiw-site` on port 80. The RelayWork Store service worker requires HTTPS outside localhost.

Canonical links and sitemap URLs still point to GitHub Pages. The counter in `site.js` only runs on the original GitHub Pages origin. Review these settings before making a new domain the primary site.
