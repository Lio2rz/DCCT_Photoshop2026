# Adobe Photoshop ExtendScript 

为Photoshop编写ExtendScript脚本以实现自动化任务、批量处理图像以及创建自定义功能。

Adobe Photoshop ExtendScript 使用ES3（ECMAScript 3）标准，不兼容更现代的JavaScript/React 生态及V8/ES6+ 环境。

## jsx最小单元结构

- 目录结构
```
<JSX_NAME>/
├─ <JSX_NAME>.jsx
└─ manifest.json
```

- 元数据结构
```json
{
    "schemaVersion": 1,
    "id": "photoshop.<GROUP>.<JSX_NAME>",
    "name": "<description>",
    "version": "1.0.0",
    "entry": "<JSX_NAME>.jsx",
    "support_version" :[
        {
            "min_version": "24.0",
            "version": "24.0"
        }
    ],
    "display_name" : [
        {
            "locale": "en_US",
            "value": "<Name>"
        },
        {
            "locale": "zh_CN",
            "value": "<名称>"
        },
        {
            "locale": "zh_TW",
            "value": "<名稱>"
        },
        {
            "locale": "ja_JP",
            "value": "<名称>"
        }
    ]
}
```