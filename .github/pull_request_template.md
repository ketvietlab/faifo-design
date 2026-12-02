<!-- Tiêu đề bằng tiếng Anh; mô tả bằng tiếng Việt. Xem AGENTS.md. -->

## Thay đổi

<!-- Vấn đề gì, sửa thế nào, vì sao theo cách này. -->

## Luồng nhánh

- [ ] Pull request nhắm `integration`; chỉ pull request promotion có head `integration` mới nhắm
      `develop`; `main` chỉ nhận `release/<version>` hoặc `hotfix/<version>`.
- [ ] Không có tên khách hàng, domain nội bộ, secret hay dữ liệu thật: repo và package là public.
- [ ] Không dùng lại tên cũ; định danh của design system đều mang `faifo`.

## Design system

- [ ] Đổi API hoặc hành vi của package: đã thêm mục `###` dưới `## Unreleased` trong
      `packages/faifo-design/CHANGELOG.md`.
- [ ] Component hoặc export mới: có specimen, test, `inventory-policy.json`, `registry.ts` và trang
      tài liệu trong `packages/docs/content/components`.
- [ ] Tài liệu của hành vi/hợp đồng thay đổi đã được cập nhật trong cùng thay đổi.

## Kiểm tra tại local

<!-- Integration không có CI: ghi lệnh đã chạy và kết quả. Không ghi "CI xanh". -->

```text
# Lệnh và kết quả
```

## Chưa kiểm tra

<!-- Phần nào chưa chạy, vì sao. -->
